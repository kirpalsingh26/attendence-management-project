import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center p-8 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-slate-200 border-b-blue-600 mx-auto"></div>
          <p className="mt-3 text-xs font-semibold text-slate-600">Verifying session...</p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;