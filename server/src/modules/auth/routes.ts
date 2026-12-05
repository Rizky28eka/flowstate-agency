import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { dbError, isBlank } from '../../shared/utils/db';
import { isStrongEnough, PASSWORD_RULE, SET_PASSWORD } from '../../shared/utils/password';
import { query } from '../../shared/infra/database';
import { mailReady } from '../../shared/infra/mail';
import { normalizeEmail, text } from '../../shared/utils/input';
import { authMiddleware, jwtSecret, AuthRequest } from '../../shared/middleware/auth';

const router = Router();

// Public sign-up is closed unless explicitly opened: staff create accounts, so nobody can claim a client's address first.
const registrationOpen = () => process.env.ALLOW_REGISTRATION === 'true';

const signToken = (userId: number) => jwt.sign({ userId }, jwtSecret(), { expiresIn: '7d' });

// GET /api/auth/config
router.get('/config', (_req: Request, res: Response) => {
    res.json({ registration: registrationOpen(), passwordReset: mailReady() });
});

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
    if (!registrationOpen()) {
        return res.status(403).json({ error: 'Registration is closed. Ask your administrator for an account.' });
    }
    try {
        const email = normalizeEmail(req.body.email);
        const name = text(req.body.name);
        const { password } = req.body;

        // Validation
        if (!email || !password || !name) {
            return res.status(400).json({ error: 'Email, password, and name are required' });
        }

        if (!isStrongEnough(password)) {
            return res.status(400).json({ error: PASSWORD_RULE });
        }

        // Check if user already exists
        const existingUser = await query('SELECT id FROM users WHERE lower(email) = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create user
        const result = await query(
            'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role, created_at',
            [email, passwordHash, name, 'client']
        );

        const user = result.rows[0];

        const token = signToken(user.id);

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Failed to register user' });
    }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
    try {
        const email = normalizeEmail(req.body.email);
        const password = text(req.body.password) ? (req.body.password as string) : '';

        // Validation
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Find user
        const result = await query(
            'SELECT id, email, password_hash, name, role, is_active FROM users WHERE lower(email) = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = result.rows[0];

        // Check if user is active
        if (!user.is_active) {
            return res.status(403).json({ error: 'Account is deactivated' });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const token = signToken(user.id);

        res.status(200).json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Failed to login' });
    }
});

// GET /api/auth/me (Protected route)
router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
        const result = await query(
            'SELECT id, email, name, role, avatar_url, created_at FROM users WHERE id = $1',
            [req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.status(200).json({ user: result.rows[0] });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to get user data' });
    }
});

// PUT /api/auth/me
router.put('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
    if (isBlank(req.body.name)) {
        return res.status(400).json({ error: 'Name is required' });
    }
    try {
        const result = await query(
            'UPDATE users SET name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, email, name, role, avatar_url',
            [req.body.name.trim(), req.userId]
        );
        res.json({ user: result.rows[0] });
    } catch (error) {
        dbError(res, error, 'Failed to update profile');
    }
});

// PUT /api/auth/password
router.put('/password', authMiddleware, async (req: AuthRequest, res: Response) => {
    const { current_password, new_password } = req.body;
    if (!isStrongEnough(new_password)) {
        return res.status(400).json({ error: PASSWORD_RULE });
    }
    try {
        const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
        // 400 rather than 401: the frontend treats 401 as an expired session.
        if (!(await bcrypt.compare(String(current_password ?? ''), result.rows[0].password_hash))) {
            return res.status(400).json({ error: 'Current password is incorrect' });
        }
        await query(SET_PASSWORD, [await bcrypt.hash(new_password, 10), req.userId]);
        // Every older session is now invalid; hand this one a fresh token.
        res.json({ token: signToken(req.userId!) });
    } catch (error) {
        dbError(res, error, 'Failed to change password');
    }
});

export default router;
