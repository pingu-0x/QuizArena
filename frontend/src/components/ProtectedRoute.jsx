import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export function ProtectedRoute({ allowedRole, children }) {
  const { token, user } = useAuthStore();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    const redirectPath = user.role === 'ENSEIGNANT' ? '/teacher' : '/student';
    return <Navigate to={redirectPath} replace />;
  }

  return children;
}
