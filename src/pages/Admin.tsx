import React from 'react';
import { AdminTools } from '../components/AdminTools';
import { useAuthStore } from '../stores/auth';
import { Navigate } from 'react-router-dom';

const Admin: React.FC = () => {
  const user = useAuthStore((state) => state.user);

  // Redirect non-admin users
  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8 text-gray-900 dark:text-white">Admin Dashboard</h1>
      <AdminTools />
    </div>
  );
};

export default Admin; 