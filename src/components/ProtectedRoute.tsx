
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/store/authContext';

export default function ProtectedRoute() {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return <div className="flex h-screen items-center justify-center">Loading...</div>; // Replace with better loading UI later
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return <Outlet />;
}
