import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../infra/database';

export const jwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET is not set');
    return secret;
};

export interface AuthRequest extends Request {
    userId?: number;
    userRole?: string;
}

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(' ')[1]; // Bearer TOKEN
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    let userId: number;
    try {
        userId = (jwt.verify(token, jwtSecret()) as { userId: number }).userId;
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }

    try {
        // Read the role on every request, so demotion and deactivation apply immediately.
        const result = await query('SELECT role FROM users WHERE id = $1 AND is_active', [userId]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Account is not available' });
        }
        req.userId = userId;
        req.userRole = result.rows[0].role;
        next();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to authenticate' });
    }
};

export const requireRole = (roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.userRole || !roles.includes(req.userRole)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        next();
    };
};

export const requireStaff = requireRole(['superadmin', 'admin', 'member']);
export const requireAdmin = requireRole(['superadmin', 'admin']);
