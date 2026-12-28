import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Gift } from 'lucide-react';

export default function ProtectedAdminRoute({ children }) {
  const { isAuthenticated, loading } = useAdminAuth();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#fff9f7',
          color: '#2d2b2b',
          gap: '0.75rem'
        }}
      >
        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '16px',
            background: '#fff0ed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid #fce8e6'
          }}
        >
          <Gift size={26} color="#d95e68" />
        </div>
        <p style={{ fontSize: '0.95rem', color: '#666', fontWeight: 500 }}>
          Verifying admin session...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}
