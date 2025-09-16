import React, { useState } from 'react';
import { useAuthStore } from '../stores/auth';

export const AdminTools: React.FC = () => {
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const syncVerifiedUsers = useAuthStore((state) => state.syncVerifiedUsers);

  const handleSync = async () => {
    try {
      setSyncing(true);
      setError(null);
      setSuccess(null);
      await syncVerifiedUsers();
      setSuccess('Successfully synced verified users to the users table');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync users');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="p-4">
      <div className="max-w-md mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">Admin Tools</h2>
        
        <div className="space-y-4">
          <div>
            <button
              onClick={handleSync}
              disabled={syncing}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {syncing ? 'Syncing Users...' : 'Sync Verified Users'}
            </button>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-900/50 text-red-700 dark:text-red-200 p-3 rounded-md text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 dark:bg-green-900/50 text-green-700 dark:text-green-200 p-3 rounded-md text-sm">
              {success}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}; 