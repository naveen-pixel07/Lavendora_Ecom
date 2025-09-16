import React, { useEffect } from 'react';
import { Minus, Plus, X, ArrowRight, ImageIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../stores/cart';
import DynamicPrice from './DynamicPrice';
import { useProductsStore } from '../stores/products';
import type { Database } from '../lib/database.types';

type Product = Database['public']['Tables']['products']['Row'];

// Import the same PRODUCT_IMAGES mapping from ProductDetails
const PRODUCT_IMAGES = {
  // Lavender Products
  'Premium Lavender Essential Oil': 'https://images.pexels.com/photos/4041392/pexels-photo-4041392.jpeg',
  'Organic Lavender Hand Cream': 'https://images.pexels.com/photos/6621462/pexels-photo-6621462.jpeg',
  'Lavender Sleep Pillow Mist': 'https://images.pexels.com/photos/3735217/pexels-photo-3735217.jpeg',
  'Dried Lavender Bouquet': 'https://images.pexels.com/photos/4197493/pexels-photo-4197493.jpeg',
  'Lavender Bath Salts': 'https://images.pexels.com/photos/4465124/pexels-photo-4465124.jpeg',
  'Lavender Scented Candle': 'https://images.pexels.com/photos/4195500/pexels-photo-4195500.jpeg',
  'Lavender Face Serum': 'https://images.pexels.com/photos/4465831/pexels-photo-4465831.jpeg',
  'Lavender Tea Blend': 'https://images.pexels.com/photos/5501118/pexels-photo-5501118.jpeg',
  'Lavender Room Diffuser': 'https://images.pexels.com/photos/3680534/pexels-photo-3680534.jpeg',
  'Lavender Body Lotion': 'https://images.pexels.com/photos/6621409/pexels-photo-6621409.jpeg',
  'Lavender Yoga Mat Spray': 'https://images.pexels.com/photos/4465829/pexels-photo-4465829.jpeg',
  'Lavender Sachets Set': 'https://images.pexels.com/photos/4197494/pexels-photo-4197494.jpeg',

  // Other Products
  'Meditation Cushion': 'https://images.pexels.com/photos/6740735/pexels-photo-6740735.jpeg',
  'Aromatherapy Diffuser': 'https://images.pexels.com/photos/4046316/pexels-photo-4046316.jpeg',
  'Natural Face Cream': 'https://images.pexels.com/photos/6621462/pexels-photo-6621462.jpeg',
  'Organic Serum': 'https://images.pexels.com/photos/6621264/pexels-photo-6621264.jpeg',
  'Clay Mask': 'https://images.pexels.com/photos/6621447/pexels-photo-6621447.jpeg',
  'Soy Candle': 'https://images.pexels.com/photos/4195500/pexels-photo-4195500.jpeg',
  'Reed Diffuser': 'https://images.pexels.com/photos/4195509/pexels-photo-4195509.jpeg',
  'Room Spray': 'https://images.pexels.com/photos/4195497/pexels-photo-4195497.jpeg',
  'Crystal Set': 'https://images.pexels.com/photos/4197783/pexels-photo-4197783.jpeg',
  'Ceramic Vase': 'https://images.pexels.com/photos/4197514/pexels-photo-4197514.jpeg',
  'Body Scrub': 'https://images.pexels.com/photos/4465139/pexels-photo-4465139.jpeg',
  'Body Oil': 'https://images.pexels.com/photos/4465146/pexels-photo-4465146.jpeg',
  
  // Fallback images by category
  'category_Wellness': 'https://images.pexels.com/photos/4041392/pexels-photo-4041392.jpeg',
  'category_Beauty': 'https://images.pexels.com/photos/6621462/pexels-photo-6621462.jpeg',
  'category_Home': 'https://images.pexels.com/photos/4195500/pexels-photo-4195500.jpeg',
  'category_Decor': 'https://images.pexels.com/photos/4197493/pexels-photo-4197493.jpeg',
  'category_Bath & Body': 'https://images.pexels.com/photos/4465124/pexels-photo-4465124.jpeg',
  'default': 'https://images.pexels.com/photos/4041392/pexels-photo-4041392.jpeg'
};

const getProductImage = (product: Product): string => {
  // First try to use the image_url from the database
  if (product.image_url) {
    return product.image_url;
  }
  
  // Then try to match by exact product name
  if (PRODUCT_IMAGES[product.name as keyof typeof PRODUCT_IMAGES]) {
    return PRODUCT_IMAGES[product.name as keyof typeof PRODUCT_IMAGES];
  }
  
  // If no match by name, try to match by category
  const categoryKey = `category_${product.category}` as keyof typeof PRODUCT_IMAGES;
  return PRODUCT_IMAGES[categoryKey] || PRODUCT_IMAGES.default;
};

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem } = useCartStore();
  const { products, fetchProducts } = useProductsStore();

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const cartProducts = items.map(item => {
    const product = products.find(p => p.id === item.productId);
    if (!product) return null;
    return {
      ...product,
      quantity: item.quantity,
      price_at_time: item.price
    };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  const formatINR = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const subtotal = cartProducts.reduce((sum, item) => sum + item.price_at_time * item.quantity, 0);
  const shipping = 199;
  const tax = subtotal * 0.18; // 18% GST
  const total = subtotal + shipping + tax;

  const recommendedProducts = products.slice(0, 4); // Get first 4 products as recommendations

  return (
    <div className="min-h-screen pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">Shopping Cart</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            {cartProducts.length === 0 ? (
              <div>
                <div className="text-center py-12">
                  <p className="text-gray-500 dark:text-gray-400 mb-4">Your cart is empty</p>
                  <button
                    onClick={() => navigate('/')}
                    className="bg-purple-600 text-white px-6 py-2 rounded-md hover:bg-purple-700 transition-colors"
                  >
                    Continue Shopping
                  </button>
                </div>

                {/* Recommended Products */}
                <div className="mt-12">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                    Recommended Products
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {recommendedProducts.map(product => (
                      <div
                        key={product.id}
                        className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => navigate(`/product/${product.id}`)}
                      >
                        <div className="relative w-full h-48 bg-gray-100 dark:bg-gray-700 rounded-md mb-4 overflow-hidden">
                          <img
                            src={getProductImage(product)}
                            alt={product.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = PRODUCT_IMAGES.default;
                            }}
                          />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                          {product.name}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                          {product.category}
                        </p>
                        <DynamicPrice
                          basePrice={product.base_price}
                          currentPrice={product.current_price}
                          demand={product.demand_level}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              cartProducts.map(item => (
                <div key={item.id} className="flex gap-6 p-6 mb-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                  <div className="relative w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-md overflow-hidden">
                    <img
                      src={getProductImage(item)}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = PRODUCT_IMAGES.default;
                      }}
                    />
                  </div>
                  <div className="flex-grow">
                    <div className="flex justify-between">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white">{item.name}</h3>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-gray-400 hover:text-gray-500"
                      >
                        <X size={20} />
                      </button>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{item.category}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, Math.max(0, item.quantity - 1))}
                          className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      <div className="flex flex-col items-end">
                        <DynamicPrice
                          basePrice={item.base_price}
                          currentPrice={item.current_price}
                          demand={item.demand_level}
                        />
                        <span className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          Total: {formatINR(item.price_at_time * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Order Summary */}
          {cartProducts.length > 0 && (
            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 sticky top-24">
                <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-6">Order Summary</h2>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
                    <span className="text-gray-900 dark:text-white">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Shipping</span>
                    <span className="text-gray-900 dark:text-white">{formatINR(shipping)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">GST (18%)</span>
                    <span className="text-gray-900 dark:text-white">{formatINR(tax)}</span>
                  </div>
                  <div className="border-t pt-4 mt-4">
                    <div className="flex justify-between">
                      <span className="text-lg font-medium text-gray-900 dark:text-white">Total</span>
                      <span className="text-lg font-medium text-purple-600 dark:text-purple-400">
                        {formatINR(total)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/checkout')}
                    className="w-full mt-6 bg-purple-600 text-white py-3 px-4 rounded-md hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
                  >
                    Proceed to Checkout
                    <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CartPage;