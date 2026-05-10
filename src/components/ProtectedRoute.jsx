import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { session, userRole, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'white' }}>
        Cargando...
      </div>
    );
  }

  if (!session) {
    // No está autenticado
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    // Autenticado pero no tiene el rol necesario (ej. Empleado intentando entrar a Admin)
    return <Navigate to={userRole === 'admin' ? '/admin' : '/empleado'} replace />;
  }

  return children;
}
