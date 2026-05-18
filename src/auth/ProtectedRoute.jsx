import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ allow, children }) {
  const { currentUser, userDoc, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;
  if (!currentUser) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!userDoc) return null;

  if (allow && !allow.includes(userDoc.role)) {
    if (userDoc.role === 'pending') return <Navigate to="/pending" replace />;
    return <Navigate to="/" replace />;
  }
  return children;
}
