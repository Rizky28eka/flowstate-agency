import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { dbError, isBlank } from '../../shared/utils/db';
import { isStrongEnough, PASSWORD_RULE } from '../../shared/utils/password';
import { query } from '../../shared/infra/database';
import { authMiddleware, requireStaff, requireAdmin, AuthRequest } from '../../shared/middleware/auth';

const router = Router();

router.use(authMiddleware, requireStaff);

// GET /api/users/staff (Get all users who can be assigned tasks)
router.get('/staff', async (req: Request, res: Response) => {
    try {
        const result = await query(
            "SELECT id, name, email, role, avatar_url FROM users WHERE role IN ('superadmin', 'admin', 'member') ORDER BY name ASC"
        );
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch staff members' });
    }
});

// GET /api/users (Get all users)
router.get('/', async (req: Request, res: Response) => {
    try {
        const result = await query(
            "SELECT id, name, email, role, avatar_url, is_active, created_at FROM users ORDER BY created_at DESC"
        );
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

const ROLES = ['superadmin', 'admin', 'member', 'client'];

// Only a superadmin may grant the superadmin role or touch a superadmin account.
const mayManage = async (req: AuthRequest, res: Response, role?: string) => {
    if (Number(req.params.id) === req.userId) {
        res.status(409).json({ error: 'Use Settings to change your own account' });
        return false;
    }
    const target = req.params.id ? await query('SELECT role FROM users WHERE id = $1', [req.params.id]) : null;
    if (target && target.rows.length === 0) {
        res.status(404).json({ error: 'User not found' });
        return false;
    }
    if (req.userRole !== 'superadmin' && (role === 'superadmin' || target?.rows[0].role === 'superadmin')) {
        res.status(403).json({ error: 'Only a superadmin can manage superadmins' });
        return false;
    }
    return true;
};

// POST /api/users
router.post('/', requireAdmin, async (req: AuthRequest, res: Response) => {
    const { name, email, password, role } = req.body;
    if (isBlank(name) || isBlank(email) || !ROLES.includes(role)) {
        return res.status(400).json({ error: 'Name, email and a valid role are required' });
    }
    if (!isStrongEnough(password)) {
        return res.status(400).json({ error: PASSWORD_RULE });
    }
    try {
        if (!(await mayManage(req, res, role))) return;
        const result = await query(
            'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, is_active',
            [name.trim(), email.trim().toLowerCase(), await bcrypt.hash(password, 10), role]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        if ((error as { code?: string }).code === '23505') {
            return res.status(409).json({ error: 'Email already registered' });
        }
        dbError(res, error, 'Failed to create user');
    }
});

// PUT /api/users/:id
router.put('/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
    const { role, is_active } = req.body;
    if (!ROLES.includes(role) || typeof is_active !== 'boolean') {
        return res.status(400).json({ error: 'A valid role and active flag are required' });
    }
    try {
        if (!(await mayManage(req, res, role))) return;
        const result = await query(
            'UPDATE users SET role = $1, is_active = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING id, name, email, role, is_active',
            [role, is_active, req.params.id]
        );
        res.json(result.rows[0]);
    } catch (error) {
        dbError(res, error, 'Failed to update user');
    }
});

// PUT /api/users/:id/password
router.put('/:id/password', requireAdmin, async (req: AuthRequest, res: Response) => {
    if (!isStrongEnough(req.body.password)) {
        return res.status(400).json({ error: PASSWORD_RULE });
    }
    try {
        if (!(await mayManage(req, res))) return;
        await query('UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [await bcrypt.hash(req.body.password, 10), req.params.id]);
        res.status(204).end();
    } catch (error) {
        dbError(res, error, 'Failed to reset password');
    }
});

export default router;
