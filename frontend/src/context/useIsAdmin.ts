import { useAuth } from './AuthContext';

export function useIsAdmin() {
    const role = useAuth().user?.role;
    return role === 'admin' || role === 'superadmin';
}
