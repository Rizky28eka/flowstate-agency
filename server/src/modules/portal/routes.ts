import { Router, Response } from 'express';
import { query } from '../../shared/infra/database';
import { authMiddleware, requireRole, AuthRequest } from '../../shared/middleware/auth';
import { dbError } from '../../shared/utils/db';

const router = Router();

// Everything here is scoped to the signed-in client.
router.use(authMiddleware, requireRole(['client']));

// GET /api/portal
router.get('/', async (req: AuthRequest, res: Response) => {
    try {
        const [projects, quotations, invoices] = await Promise.all([
            query('SELECT id, name, description, status, progress, end_date FROM projects WHERE client_id = $1 ORDER BY created_at DESC', [req.userId]),
            query("SELECT id, title, description, amount, status FROM quotations WHERE client_id = $1 AND status <> 'Draft' ORDER BY created_at DESC", [req.userId]),
            query(
                'SELECT i.id, i.invoice_number, i.amount, i.status, i.due_date, p.name AS project_name, u.name AS client_name FROM invoices i LEFT JOIN projects p ON i.project_id = p.id JOIN users u ON i.client_id = u.id WHERE i.client_id = $1 ORDER BY i.due_date DESC',
                [req.userId]
            ),
        ]);
        res.json({ projects: projects.rows, quotations: quotations.rows, invoices: invoices.rows });
    } catch (error) {
        dbError(res, error, 'Failed to load portal');
    }
});

// PUT /api/portal/quotations/:id
router.put('/quotations/:id', async (req: AuthRequest, res: Response) => {
    const { status } = req.body;
    if (!['Accepted', 'Rejected'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }
    try {
        const result = await query(
            "UPDATE quotations SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND client_id = $3 AND status = 'Sent' RETURNING id, status",
            [status, req.params.id, req.userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'No quotation is waiting for your decision' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        dbError(res, error, 'Failed to record decision');
    }
});

export default router;
