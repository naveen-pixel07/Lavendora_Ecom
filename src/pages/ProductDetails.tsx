import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShoppingCart, Star, ArrowLeft } from 'lucide-react';
import { useProductsStore } from '../stores/products';
import { useCartStore } from '../stores/cart';
import { useAuthStore } from '../stores/auth';
import DynamicPrice from '../components/DynamicPrice';
import type { Database } from '../lib/database.types';

type Product = Database['public']['Tables']['products']['Row'];
type ProductWithReviews = Product & {
  reviews?: Array<{
    rating: number;
    comment: string;
    created_at: string;
    users: {
      first_name: string;
      last_name: string;
    };
  }>;
};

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

const calculateDemand = (stockQuantity: number): 'high' | 'normal' | 'low' => {
  if (stockQuantity <= 20) return 'high';
  if (stockQuantity <= 50) return 'normal';
  return 'low';
};

const ProductDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getProduct, fetchProductsByCategory } = useProductsStore();
  const { addItem } = useCartStore();
  const { user } = useAuthStore();
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<ProductWithReviews | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) {
        setError('Product ID is missing');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const { data, error: productError } = await getProduct(id);
        
        if (productError) {
          throw productError;
        }
        
        if (!data) {
          throw new Error('Product not found');
        }

        setProduct(data);

        // Fetch related products from the same category
        const { data: relatedData } = await fetchProductsByCategory(data.category);
        if (relatedData) {
          // Filter out the current product and limit to 4 products
          setRelatedProducts(relatedData.filter(p => p.id !== data.id).slice(0, 4));
        }
      } catch (err) {
        console.error('Error fetching product:', err);
        setError('Failed to load product details. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id, getProduct, fetchProductsByCategory]);

  const handleAddToCart = async () => {
    if (!product) return;
    
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setAddingToCart(true);
      setError(null);
      await addItem(product.id, quantity, product.current_price);
      navigate('/cart');
    } catch (error) {
      console.error('Error adding to cart:', error);
      setError('Failed to add item to cart. Please try again.');
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen pt-20 flex flex-col items-center justify-center">
        <p className="text-red-600 dark:text-red-400 mb-4">{error || 'Product not found'}</p>
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-purple-600 hover:text-purple-700"
        >
          <ArrowLeft size={20} />
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-purple-600 hover:text-purple-700 mb-6"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Product Image */}
          <div className="aspect-w-1 aspect-h-1 rounded-lg overflow-hidden bg-gray-100">
            <img
              src={product ? getProductImage(product) : PRODUCT_IMAGES.default}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Product Info */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{product.name}</h1>
            <div className="mt-2">
              <span className="text-sm text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900 px-3 py-1 rounded-full">
                {product.category}
              </span>
            </div>

            <div className="mt-4">
              <DynamicPrice
                basePrice={Number(product.base_price)}
                currentPrice={Number(product.current_price)}
                demand={calculateDemand(product.stock_quantity)}
              />
            </div>

            <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Description</h3>
              <p className="mt-2 text-gray-600 dark:text-gray-300">{product.description}</p>
            </div>

            <div className="mt-6">
              <div className="flex items-center gap-4">
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={20}
                      className={`${
                        star <= (product.reviews?.[0]?.rating || 0)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300 dark:text-gray-600'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {product.reviews?.length || 0} reviews
                </span>
              </div>
            </div>

            <div className="mt-8">
              <div className="flex items-center gap-4">
                <div className="flex items-center">
                  <label htmlFor="quantity" className="sr-only">
                    Quantity
                  </label>
                  <select
                    id="quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="rounded-md border-gray-300 py-1.5 text-base leading-5 font-medium text-gray-700 text-left shadow-sm focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 sm:text-sm"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleAddToCart}
                  disabled={addingToCart}
                  className={`flex-1 ${
                    addingToCart 
                      ? 'bg-purple-400 cursor-not-allowed' 
                      : 'bg-purple-600 hover:bg-purple-700'
                  } text-white px-6 py-3 rounded-md transition-colors flex items-center justify-center gap-2`}
                >
                  <ShoppingCart size={20} />
                  {addingToCart ? 'Adding...' : 'Add to Cart'}
                </button>
              </div>
            </div>

            {/* Stock Status */}
            <div className="mt-6">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Stock Status:{' '}
                            <span className={`font-medium ${
              product.stock_quantity > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
            </span>
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Demand Level:{' '}
                <span className={`font-medium ${
                  calculateDemand(product.stock_quantity) === 'high' ? 'text-red-600' :
                  calculateDemand(product.stock_quantity) === 'normal' ? 'text-yellow-600' :
                  'text-green-600'
                }`}>
                  {calculateDemand(product.stock_quantity).toUpperCase()}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-8">
              Related Products
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((relatedProduct) => (
                <div 
                  key={relatedProduct.id}
                  className="group relative cursor-pointer flex flex-col h-full"
                  onClick={() => navigate(`/product/${relatedProduct.id}`)}
                >
                  <div className="aspect-w-1 aspect-h-1 rounded-lg overflow-hidden bg-gray-100">
                    <img
                      src={getProductImage(relatedProduct)}
                      alt={relatedProduct.name}
                      className="w-full h-48 object-cover group-hover:opacity-75 transition-opacity"
                    />
                  </div>
                  <div className="mt-4 flex-grow">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                        {relatedProduct.name}
                      </h3>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {relatedProduct.category}
                      </p>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                        {relatedProduct.description}
                      </p>
                    </div>
                    <div className="mt-2">
                      <DynamicPrice
                        basePrice={Number(relatedProduct.base_price)}
                        currentPrice={Number(relatedProduct.current_price)}
                        demand={calculateDemand(relatedProduct.stock_quantity)}
                      />
                    </div>
                  </div>
                  <button className="mt-4 w-full bg-purple-600 text-white py-2 rounded-md hover:bg-purple-700 transition-colors">
                    View Details
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetails;