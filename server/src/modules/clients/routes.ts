import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { query } from '../../shared/infra/database';
import { normalizeEmail, text } from '../../shared/utils/input';
import { authMiddleware, requireStaff, requireAdmin } from '../../shared/middleware/auth';

const router = Router();

// Apply auth middleware to all client routes
router.use(authMiddleware, requireStaff);

// GET /api/clients
router.get('/', async (req: Request, res: Response) => {
    try {
        const result = await query(
            "SELECT id, email, name, role, avatar_url, is_active, created_at FROM users WHERE role = 'client' ORDER BY name ASC"
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Database Error:', error);
        res.status(500).json({ error: 'Failed to fetch clients' });
    }
});

// GET /api/clients/:id
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const result = await query(
            "SELECT id, email, name, role, avatar_url, is_active, created_at FROM users WHERE id = $1 AND role = 'client'",
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Client not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch client' });
    }
});

// POST /api/clients (Create a new client user)
router.post('/', requireAdmin, async (req: Request, res: Response) => {
    const name = text(req.body.name);
    const email = normalizeEmail(req.body.email);
    if (!name || !email) {
        return res.status(400).json({ error: 'Name and email are required' });
    }
    try {
        // Clients cannot sign in until they are given a password, so store an unguessable one.
        const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
        const result = await query(
            "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'client') RETURNING id, name, email, role, is_active, created_at",
            [name, email, passwordHash]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        if ((error as { code?: string }).code === '23505') {
            return res.status(409).json({ error: 'Email already registered' });
        }
        console.error(error);
        res.status(500).json({ error: 'Failed to create client' });
    }
});

// PUT /api/clients/:id
router.put('/:id', requireAdmin, async (req: Request, res: Response) => {
    const name = text(req.body.name);
    const email = normalizeEmail(req.body.email);
    if (!name || !email) {
        return res.status(400).json({ error: 'Name and email are required' });
    }
    try {
        const result = await query(
            "UPDATE users SET name = $1, email = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND role = 'client' RETURNING id, name, email, role, is_active, created_at",
            [name, email, req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Client not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        if ((error as { code?: string }).code === '23505') {
            return res.status(409).json({ error: 'Email already registered' });
        }
        console.error(error);
        res.status(500).json({ error: 'Failed to update client' });
    }
});

// DELETE /api/clients/:id
router.delete('/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
        const used = await query(
            'SELECT 1 FROM projects WHERE client_id = $1 UNION ALL SELECT 1 FROM invoices WHERE client_id = $1 UNION ALL SELECT 1 FROM quotations WHERE client_id = $1 LIMIT 1',
            [req.params.id]
        );
        if (used.rows.length > 0) {
            return res.status(409).json({ error: 'Client still has projects, quotations or invoices' });
        }
        const result = await query("DELETE FROM users WHERE id = $1 AND role = 'client' RETURNING id", [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Client not found' });
        }
        res.status(204).end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete client' });
    }
});

export default router;
