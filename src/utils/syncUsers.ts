import { useAuthStore } from '../stores/auth';

export async function syncVerifiedUsers() {
  try {
    const authStore = useAuthStore.getState();
    await authStore.syncVerifiedUsers();
    console.log('User sync completed successfully');
  } catch (error) {
    console.error('Failed to sync users:', error);
  }
} 