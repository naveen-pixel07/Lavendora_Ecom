import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: any | null;
  loading: boolean;
  initialized: boolean;
  initializeAuth: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, firstName: string, lastName: string) => Promise<void>;
  signOut: () => Promise<void>;
  syncVerifiedUsers: () => Promise<{ success: boolean; message: string }>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  loading: true,
  initialized: false,

  initializeAuth: async () => {
    try {
      set({ loading: true });
      
      // Get initial session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        // Get user profile data
        const { data: userData, error: profileError } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        // If user profile doesn't exist, create it
        if (!userData && session.user.email) {
          try {
            const { data: newProfile, error: createError } = await supabase
              .from('users')
              .insert({
                id: session.user.id,
                email: session.user.email,
                first_name: session.user.user_metadata.first_name || '',
                last_name: session.user.user_metadata.last_name || '',
                role: 'customer',
                status: 'active',
                created_at: new Date().toISOString(),
                last_login: new Date().toISOString()
              })
              .select()
              .single();

            if (createError) {
              console.error('Profile creation error:', createError);
              throw createError;
            }

            if (!newProfile) {
              throw new Error('Failed to create user profile: No data returned');
            }

            set({ 
              session,
              user: newProfile,
              loading: false,
              initialized: true
            });
          } catch (error) {
            console.error('Error creating profile:', error);
            // If profile creation fails, try to fetch it one more time
            const { data: existingProfile, error: fetchError } = await supabase
              .from('users')
              .select()
              .eq('id', session.user.id)
              .single();

            if (fetchError || !existingProfile) {
              throw error; // Re-throw the original error if we can't find an existing profile
            }

            set({ 
              session,
              user: existingProfile,
              loading: false,
              initialized: true
            });
          }
        } else {
          set({ 
            session,
            user: userData || null,
            loading: false,
            initialized: true
          });
        }
      } else {
        set({ 
          session: null,
          user: null,
          loading: false,
          initialized: true
        });
      }

      // Set up auth state change subscription
      supabase.auth.onAuthStateChange(
        async (event, session) => {
          if (session?.user) {
            const { data: userData, error: profileError } = await supabase
              .from('users')
              .select('*')
              .eq('id', session.user.id)
              .maybeSingle();

            if (profileError) throw profileError;

            // If user profile doesn't exist, create it
            if (!userData && session.user.email) {
              try {
                const { data: newProfile, error: createError } = await supabase
                  .from('users')
                  .insert({
                    id: session.user.id,
                    email: session.user.email,
                    first_name: session.user.user_metadata.first_name || '',
                    last_name: session.user.user_metadata.last_name || '',
                    role: 'customer',
                    status: 'active',
                    created_at: new Date().toISOString(),
                    last_login: new Date().toISOString()
                  })
                  .select()
                  .single();

                if (createError) {
                  console.error('Profile creation error:', createError);
                  throw createError;
                }

                if (!newProfile) {
                  throw new Error('Failed to create user profile: No data returned');
                }

                set({ session, user: newProfile });
              } catch (error) {
                console.error('Error creating profile:', error);
                // If profile creation fails, try to fetch it one more time
                const { data: existingProfile, error: fetchError } = await supabase
                  .from('users')
                  .select()
                  .eq('id', session.user.id)
                  .single();

                if (fetchError || !existingProfile) {
                  throw error; // Re-throw the original error if we can't find an existing profile
                }

                set({ session, user: existingProfile });
              }
            } else {
              set({ session, user: userData || null });
            }
          } else {
            set({ session: null, user: null });
          }
        }
      );
    } catch (error) {
      console.error('Error initializing auth:', error);
      set({ 
        loading: false,
        initialized: true,
        session: null,
        user: null
      });
    }
  },

  signIn: async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // After successful sign in, ensure user profile exists
      if (data.user) {
        const { data: profileData, error: profileError } = await supabase
          .rpc('create_user_profile', {
            user_id: data.user.id,
            user_email: data.user.email || '',
            first_name: data.user.user_metadata?.first_name || '',
            last_name: data.user.user_metadata?.last_name || ''
          });

        if (profileError) {
          console.error('Error ensuring user profile:', profileError);
          // Don't throw here, as the user is still authenticated
        }
      }

      set({ user: data.user, session: data.session });
    } catch (error) {
      console.error('Error signing in:', error);
      throw error;
    }
  },

  signUp: async (email: string, password: string, firstName: string, lastName: string) => {
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });

      if (authError) throw authError;

      if (!authData.user) {
        throw new Error('Failed to create user');
      }

      // Check if email confirmation is required
      if (authData.session === null) {
        // Email confirmation is required
        return set({ 
          user: null, 
          session: null 
        });
      }

      // If we have a session, user is auto-confirmed, create profile
      const { data: profileData, error: profileError } = await supabase
        .rpc('create_user_profile', {
          user_id: authData.user.id,
          user_email: email,
          first_name: firstName,
          last_name: lastName
        });

      if (profileError) {
        console.error('Error creating profile:', profileError);
        throw profileError;
      }

      set({ user: authData.user, session: authData.session });
    } catch (error) {
      console.error('Error signing up:', error);
      throw error;
    }
  },

  signOut: async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      set({ user: null, session: null });
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  },

  syncVerifiedUsers: async () => {
    try {
      // Get current session to ensure we're authenticated
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session) throw new Error('No active session');

      // Get all users from auth
      const { data: authUsers, error: authError } = await supabase
        .from('users')
        .select('id, email')
        .is('id', null);  // This gets users that don't exist in the users table

      if (authError) {
        console.error('Error fetching users:', authError);
        throw authError;
      }

      console.log('Current auth state:', { session, authUsers });

      // Get the current user's details to verify we can create profiles
      const { data: currentUser, error: currentUserError } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single();

      console.log('Current user details:', { currentUser, error: currentUserError });

      // Try direct insertion for the current user as a test
      if (!currentUser) {
        const { data: newUser, error: insertError } = await supabase
          .from('users')
          .insert({
            id: session.user.id,
            email: session.user.email,
            first_name: session.user.user_metadata?.first_name || '',
            last_name: session.user.user_metadata?.last_name || '',
            role: 'customer',
            status: 'active',
            created_at: new Date().toISOString(),
            last_login: new Date().toISOString()
          })
          .select()
          .single();

        console.log('Attempted to create current user:', { newUser, error: insertError });
      }

      // Let's try using the RPC function for the current user
      const { data: rpcResult, error: rpcError } = await supabase
        .rpc('create_user_profile', {
          user_id: session.user.id,
          user_email: session.user.email || '',
          first_name: session.user.user_metadata?.first_name || '',
          last_name: session.user.user_metadata?.last_name || ''
        });

      console.log('RPC function result:', { rpcResult, error: rpcError });

      return { success: true, message: 'Sync attempt completed' };
    } catch (error) {
      console.error('Error in syncVerifiedUsers:', error);
      throw error;
    }
  },
}));