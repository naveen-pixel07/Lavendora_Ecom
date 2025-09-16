import { create } from 'zustand';
import { supabase } from '../lib/supabase';

interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
}

interface CartState {
  items: CartItem[];
  addItem: (productId: string, quantity: number, price: number) => Promise<void>;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  checkout: () => Promise<void>;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  addItem: async (productId: string, quantity: number, price: number) => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Please sign in to add items to your cart');
    }

    set((state) => {
      const existingItem = state.items.find((item) => item.productId === productId);
      
      if (existingItem) {
        return {
          items: state.items.map((item) =>
            item.productId === productId
              ? { ...item, quantity: item.quantity + quantity }
              : item
          ),
        };
      }
      
      return {
        items: [...state.items, { id: crypto.randomUUID(), productId, quantity, price }],
      };
    });
  },
  removeItem: (productId: string) => {
    set((state) => ({
      items: state.items.filter((item) => item.productId !== productId),
    }));
  },
  updateQuantity: (productId: string, quantity: number) => {
    set((state) => ({
      items: state.items.map((item) =>
        item.productId === productId ? { ...item, quantity } : item
      ),
    }));
  },
  clearCart: () => {
    set({ items: [] });
  },
  checkout: async () => {
    try {
      const { items } = get();
      console.log('Starting checkout with items:', items);

      const { data: { user } } = await supabase.auth.getUser();
      console.log('Current user:', user);

      if (!user) {
        throw new Error('Please sign in to complete your purchase');
      }

      if (items.length === 0) {
        throw new Error('Your cart is empty');
      }

      // First check if user profile already exists
      const { data: existingProfile, error: profileCheckError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      console.log('Existing profile check:', { existingProfile, profileCheckError });

      let userProfile = existingProfile;

      if (!existingProfile) {
        // Only try to create profile if it doesn't exist
        console.log('Creating new user profile...');
        const { data: newProfile, error: profileError } = await supabase
          .from('users')
          .upsert({
            id: user.id,
            email: user.email || '',
            first_name: user.user_metadata?.first_name || '',
            last_name: user.user_metadata?.last_name || '',
            role: 'customer',
            status: 'active',
            created_at: new Date().toISOString(),
            last_login: new Date().toISOString()
          }, {
            onConflict: 'id',
            ignoreDuplicates: false
          })
          .select()
          .single();

        if (profileError) {
          console.error('Detailed profile creation error:', profileError);
          throw new Error(`Unable to create user profile: ${profileError.message}`);
        }

        if (!newProfile) {
          throw new Error('Failed to create user profile: No data returned');
        }

        console.log('New profile created:', newProfile);
        userProfile = newProfile;
      }

      const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const shipping = 199;
      const tax = subtotal * 0.18; // 18% GST
      const totalAmount = subtotal + shipping + tax;
      console.log('Order details:', { subtotal, shipping, tax, totalAmount });

      // Create the order
      console.log('Creating order...');
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([
          {
            user_id: userProfile.id,
            total_amount: totalAmount,
            status: 'pending',
          },
        ])
        .select()
        .single();

      if (orderError) {
        console.error('Error creating order:', orderError);
        throw new Error(`Unable to create your order: ${orderError.message}`);
      }

      if (!order) {
        throw new Error('Failed to create order: No order data returned');
      }
      console.log('Order created successfully:', order);

      // Create the order items
      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.productId,
        quantity: item.quantity,
        price_at_time: item.price,
      }));
      console.log('Creating order items:', orderItems);

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) {
        console.error('Error creating order items:', itemsError);
        // Try to delete the order if items creation fails
        await supabase.from('orders').delete().eq('id', order.id);
        throw new Error('Failed to create order items');
      }

      // Clear the cart after successful order
      get().clearCart();
      return order;
    } catch (error) {
      console.error('Error during checkout:', error);
      throw error;
    }
  },
}));