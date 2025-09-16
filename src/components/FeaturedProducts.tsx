import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DynamicPrice from './DynamicPrice';
import { useProductsStore } from '../stores/products';
import type { Database } from '../lib/database.types';

type Product = Database['public']['Tables']['products']['Row'];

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

const getProductImage = (name: string, category: string): string => {
  // First try to match by exact product name
  if (PRODUCT_IMAGES[name as keyof typeof PRODUCT_IMAGES]) {
    return PRODUCT_IMAGES[name as keyof typeof PRODUCT_IMAGES];
  }
  
  // If no match by name, try to match by category
  const categoryKey = `category_${category}` as keyof typeof PRODUCT_IMAGES;
  return PRODUCT_IMAGES[categoryKey] || PRODUCT_IMAGES.default;
};

const calculateDemand = (stockQuantity: number): 'high' | 'normal' | 'low' => {
  if (stockQuantity <= 20) return 'high';
  if (stockQuantity <= 50) return 'normal';
  return 'low';
};

const FeaturedProducts: React.FC = () => {
  const navigate = useNavigate();
  const { fetchProducts } = useProductsStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);
        const { data, error } = await fetchProducts();
        if (error) throw error;
        console.log('Fetched products:', data?.length || 0);
        setProducts(data || []);
      } catch (err) {
        console.error('Error loading products:', err);
        setError('Failed to load products');
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [fetchProducts]);

  if (loading) {
    return (
      <div id="featured" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white text-center mb-12">
          Featured Products
        </h2>
        <div className="flex justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div id="featured" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white text-center mb-12">
          Featured Products
        </h2>
        <div className="text-center text-red-600 dark:text-red-400">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div id="featured" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white text-center mb-12">
        Featured Products
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.map((product) => (
          <div 
            key={product.id} 
            className="group relative cursor-pointer flex flex-col h-full"
            onClick={() => navigate(`/product/${product.id}`)}
          >
            <div className="aspect-w-1 aspect-h-1 rounded-lg overflow-hidden bg-gray-100">
              <img
                src={getProductImage(product.name, product.category)}
                alt={product.name}
                className="w-full h-48 object-cover group-hover:opacity-75 transition-opacity"
              />
            </div>
            <div className="mt-4 flex-grow">
              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                  {product.name}
                </h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{product.category}</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{product.description}</p>
              </div>
              <div className="mt-2">
                <DynamicPrice
                  basePrice={Number(product.base_price)}
                  currentPrice={Number(product.current_price)}
                  demand={calculateDemand(product.stock_quantity)}
                />
              </div>
              <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                <span className={`font-medium ${
                  product.stock_quantity > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>
            </div>
            <button className="mt-4 w-full bg-purple-600 text-white py-2 rounded-md hover:bg-purple-700 transition-colors">
              View Details
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FeaturedProducts;