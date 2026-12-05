import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    const { user, logout } = useAuth();

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role === 'client') {
        return (
            <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
                <h1 className="text-2xl font-bold text-slate-900">Your account is waiting for access</h1>
                <p className="text-slate-500">Ask an administrator to grant your account access.</p>
                <button onClick={logout} className="px-4 py-2 border border-slate-200 rounded-lg font-medium">Sign out</button>
            </main>
        );
    }

    return <>{children}</>;
};

export default ProtectedRoute;
