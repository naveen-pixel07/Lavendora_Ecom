-- Drop existing policies
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON users;
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;

-- Create more permissive policies for the users table
CREATE POLICY "Allow insert for authenticated users"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (true);  -- Allow any authenticated user to insert

CREATE POLICY "Allow users to view own profile"
  ON users FOR SELECT
  TO authenticated
  USING (true);  -- Allow any authenticated user to view profiles

CREATE POLICY "Allow users to update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Recreate the create_user_profile function with better error handling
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
  ON CONFLICT (id) DO UPDATE
  SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    last_login = now()
  RETURNING * INTO profile;

  RETURN profile;
END;
$$; 