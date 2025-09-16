import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Review = Database['public']['Tables']['reviews']['Row'];

interface ReviewsState {
  reviews: Review[];
  loading: boolean;
  error: string | null;
  fetchProductReviews: (productId: string) => Promise<void>;
  addReview: (productId: string, rating: number, comment: string) => Promise<void>;
  updateReview: (reviewId: string, rating: number, comment: string) => Promise<void>;
  deleteReview: (reviewId: string) => Promise<void>;
}

export const useReviewsStore = create<ReviewsState>((set, get) => ({
  reviews: [],
  loading: false,
  error: null,
  fetchProductReviews: async (productId: string) => {
    try {
      set({ loading: true, error: null });
      const { data, error } = await supabase
        .from('reviews')
        .select('*, users(first_name, last_name)')
        .eq('product_id', productId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ reviews: data || [], loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },
  addReview: async (productId: string, rating: number, comment: string) => {
    try {
      set({ loading: true, error: null });
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('reviews')
        .insert([
          {
            product_id: productId,
            user_id: user.id,
            rating,
            comment,
          },
        ]);

      if (error) throw error;
      await get().fetchProductReviews(productId);
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },
  updateReview: async (reviewId: string, rating: number, comment: string) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase
        .from('reviews')
        .update({ rating, comment })
        .eq('id', reviewId);

      if (error) throw error;
      
      const review = get().reviews.find(r => r.id === reviewId);
      if (review) {
        await get().fetchProductReviews(review.product_id);
      }
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },
  deleteReview: async (reviewId: string) => {
    try {
      set({ loading: true, error: null });
      const review = get().reviews.find(r => r.id === reviewId);
      
      const { error } = await supabase
        .from('reviews')
        .delete()
        .eq('id', reviewId);

      if (error) throw error;
      
      if (review) {
        await get().fetchProductReviews(review.product_id);
      }
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },
}));