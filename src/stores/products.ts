import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Product = Database['public']['Tables']['products']['Row'];

interface ProductsState {
  products: Product[];
  loading: boolean;
  error: string | null;
  fetchProducts: () => Promise<{ data: Product[] | null; error: Error | null }>;
  getProduct: (id: string) => Promise<{ data: Product | null; error: Error | null }>;
  searchProducts: (query: string) => Promise<{ data: Product[] | null; error: Error | null }>;
  fetchProductsByCategory: (category: string) => Promise<{ data: Product[] | null; error: Error | null }>;
}

export const useProductsStore = create<ProductsState>((set) => ({
  products: [],
  loading: false,
  error: null,
  fetchProducts: async () => {
    try {
      set({ loading: true, error: null });
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ products: data || [], loading: false });
      return { data, error: null };
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      return { data: null, error: error as Error };
    }
  },
  getProduct: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          reviews (
            rating,
            comment,
            created_at,
            users (
              first_name,
              last_name
            )
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching product:', error);
      return { data: null, error: error as Error };
    }
  },
  searchProducts: async (query: string) => {
    try {
      set({ loading: true, error: null });
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .or(`name.ilike.%${query}%, description.ilike.%${query}%`)
        .order('name', { ascending: true });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error searching products:', error);
      return { data: null, error: error as Error };
    } finally {
      set({ loading: false });
    }
  },
  fetchProductsByCategory: async (category: string) => {
    try {
      set({ loading: true, error: null });
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('category', category)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching products by category:', error);
      return { data: null, error: error as Error };
    } finally {
      set({ loading: false });
    }
  },
}));