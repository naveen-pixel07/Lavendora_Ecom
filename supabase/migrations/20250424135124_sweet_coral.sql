/*
  # Initial Database Schema

  1. New Tables
    - users
    - products
    - orders
    - order_items
    - reviews

  2. Views
    - product_analytics
    - user_order_summary

  3. Functions and Triggers
    - trigger_set_timestamp
    - calculate_order_total
    - update_product_demand
*/

-- Create timestamp trigger function
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create custom types
CREATE TYPE user_role AS ENUM ('customer', 'admin');
CREATE TYPE user_status AS ENUM ('active', 'inactive', 'banned');
CREATE TYPE order_status AS ENUM ('pending', 'processing', 'shipped', 'delivered', 'cancelled');
CREATE TYPE demand_level AS ENUM ('low', 'normal', 'high');

-- Create users table
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  first_name varchar(50) NOT NULL,
  last_name varchar(50) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login timestamptz,
  role user_role NOT NULL DEFAULT 'customer',
  status user_status NOT NULL DEFAULT 'active',
  CONSTRAINT email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Create products table
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  base_price decimal(10,2) NOT NULL CHECK (base_price >= 0),
  current_price decimal(10,2) NOT NULL CHECK (current_price >= 0),
  category text NOT NULL,
  demand_level demand_level NOT NULL DEFAULT 'normal',
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create orders table
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  total_amount decimal(10,2) NOT NULL CHECK (total_amount >= 0),
  status order_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create order_items table
CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  quantity integer NOT NULL CHECK (quantity > 0),
  price_at_time decimal(10,2) NOT NULL CHECK (price_at_time >= 0)
);

-- Create reviews table
CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id),
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(product_id, user_id)
);

-- Create product_analytics view
CREATE VIEW product_analytics AS
SELECT 
  p.id,
  p.name,
  p.category,
  COUNT(DISTINCT o.id) as total_orders,
  COALESCE(SUM(oi.quantity), 0) as total_units_sold,
  COALESCE(AVG(r.rating), 0) as avg_rating,
  COUNT(DISTINCT r.id) as review_count,
  MAX(oi.price_at_time) as highest_sold_price,
  MIN(oi.price_at_time) as lowest_sold_price
FROM products p
LEFT JOIN order_items oi ON p.id = oi.product_id
LEFT JOIN orders o ON oi.order_id = o.id
LEFT JOIN reviews r ON p.id = r.product_id
GROUP BY p.id, p.name, p.category;

-- Create user_order_summary view
CREATE VIEW user_order_summary AS
SELECT 
  u.id as user_id,
  u.email,
  COUNT(DISTINCT o.id) as total_orders,
  COALESCE(SUM(o.total_amount), 0) as total_spent,
  MAX(o.created_at) as last_order_date,
  COUNT(DISTINCT r.id) as total_reviews
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
LEFT JOIN reviews r ON u.id = r.user_id
GROUP BY u.id, u.email;

-- Create function to calculate order total
CREATE OR REPLACE FUNCTION calculate_order_total(order_id uuid)
RETURNS decimal(10,2) AS $$
DECLARE
  total decimal(10,2);
BEGIN
  SELECT SUM(quantity * price_at_time)
  INTO total
  FROM order_items
  WHERE order_id = order_id;
  RETURN COALESCE(total, 0);
END;
$$ LANGUAGE plpgsql;

-- Create function to update product demand
CREATE OR REPLACE FUNCTION update_product_demand()
RETURNS trigger AS $$
BEGIN
  UPDATE products
  SET demand_level = 
    CASE 
      WHEN stock_quantity <= 10 THEN 'high'::demand_level
      WHEN stock_quantity <= 50 THEN 'normal'::demand_level
      ELSE 'low'::demand_level
    END
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER update_product_timestamp
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER update_order_timestamp
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION trigger_set_timestamp();

CREATE TRIGGER check_stock_quantity
  AFTER INSERT OR UPDATE ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION update_product_demand();

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can manage profiles" ON users;
DROP POLICY IF EXISTS "Users can create orders" ON orders;
DROP POLICY IF EXISTS "Users can create order items" ON order_items;

-- Create separate policies for different operations
CREATE POLICY "Enable insert for authenticated users"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create more permissive policies
CREATE POLICY "Users can create orders"
  ON orders FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can create order items"
  ON order_items FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can create reviews"
  ON reviews FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Add update policies for related tables
CREATE POLICY "Users can update their orders"
  ON orders FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their reviews"
  ON reviews FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Add delete policies for related tables
CREATE POLICY "Users can delete their reviews"
  ON reviews FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Add delete policy for orders
CREATE POLICY "Users can delete their orders"
  ON orders FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Existing select policies
CREATE POLICY "Anyone can view products"
  ON products FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can view their own orders"
  ON orders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their order items"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view all reviews"
  ON reviews FOR SELECT
  TO authenticated
  USING (true);

-- Insert sample data
INSERT INTO products (name, description, base_price, current_price, category, stock_quantity) VALUES
('Premium Lavender Essential Oil', 'Pure lavender essential oil for aromatherapy', 29.99, 34.99, 'Wellness', 100),
('Organic Lavender Hand Cream', 'Moisturizing hand cream with natural lavender', 19.99, 16.99, 'Beauty', 150),
('Lavender Sleep Pillow Mist', 'Relaxing pillow spray for better sleep', 24.99, 24.99, 'Wellness', 75),
('Dried Lavender Bouquet', 'Beautiful dried lavender bouquet for decoration', 34.99, 39.99, 'Decor', 50);

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS create_user_profile;

-- Create a function to handle user profile creation
CREATE OR REPLACE FUNCTION create_user_profile(
  user_id uuid,
  user_email text,
  first_name text DEFAULT '',
  last_name text DEFAULT ''
)
RETURNS users
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  profile users;
BEGIN
  -- Try to insert new profile
  INSERT INTO users (
    id,
    email,
    first_name,
    last_name,
    role,
    status,
    created_at,
    last_login
  )
  VALUES (
    user_id,
    user_email,
    first_name,
    last_name,
    'customer',
    'active',
    now(),
    now()
  )
  RETURNING * INTO profile;

  RETURN profile;
EXCEPTION
  WHEN unique_violation THEN
    -- If profile exists, update it
    UPDATE users
    SET 
      first_name = COALESCE(NULLIF($3, ''), users.first_name),
      last_name = COALESCE(NULLIF($4, ''), users.last_name),
      last_login = now()
    WHERE id = $1 OR email = $2
    RETURNING * INTO profile;
    
    RETURN profile;
  WHEN OTHERS THEN
    RAISE;
END;
$$;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION create_user_profile(uuid, text, text, text) TO authenticated;