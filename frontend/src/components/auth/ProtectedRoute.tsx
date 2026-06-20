import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
    children: React.ReactNode;
    allowedRoles?: string[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
    const token = localStorage.getItem('access_token');
    const userStr = localStorage.getItem('user');

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && userStr) {
        try {
            const user = JSON.parse(userStr);
            if (!allowedRoles.includes(user.role)) {
                return <Navigate to="/" replace />;
            }
        } catch (e) {
            console.error('Failed to parse user from localStorage');
        }
    }

    return <>{children}</>;
};

export default ProtectedRoute;
