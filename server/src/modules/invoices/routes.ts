import { Router, Request, Response } from 'express';
import { query } from '../../shared/infra/database';
import { text } from '../../shared/utils/input';
import { authMiddleware, requireStaff, requireAdmin } from '../../shared/middleware/auth';

const router = Router();

router.use(authMiddleware, requireStaff);

// GET /api/invoices
router.get('/', async (req: Request, res: Response) => {
    try {
        const result = await query(`
            SELECT i.*, p.name as project_name, u.name as client_name 
            FROM invoices i 
            LEFT JOIN projects p ON i.project_id = p.id 
            LEFT JOIN users u ON i.client_id = u.id 
            ORDER BY i.created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch invoices' });
    }
});

// GET /api/invoices/:id
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const result = await query(
            "SELECT i.*, p.name as project_name, u.name as client_name FROM invoices i LEFT JOIN projects p ON i.project_id = p.id LEFT JOIN users u ON i.client_id = u.id WHERE i.id = $1",
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch invoice' });
    }
});

const STATUSES = ['Pending', 'Paid', 'Overdue', 'Cancelled'];

// POST /api/invoices
router.post('/', requireAdmin, async (req: Request, res: Response) => {
    const { project_id, amount, due_date } = req.body;
    const invoice_number = text(req.body.invoice_number);
    if (!project_id || !invoice_number || !(Number(amount) > 0) || !due_date) {
        return res.status(400).json({ error: 'Project, invoice number, a positive amount and due date are required' });
    }
    try {
        // The client always comes from the project, never from the request.
        const result = await query(
            `INSERT INTO invoices (project_id, client_id, invoice_number, amount, due_date)
            SELECT id, client_id, $2, $3, $4 FROM projects WHERE id = $1
            RETURNING *`,
            [project_id, invoice_number, amount, due_date]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }
        res.status(201).json(result.rows[0]);
    } catch (error) {
        if ((error as { code?: string }).code === '23505') {
            return res.status(409).json({ error: 'Invoice number already exists' });
        }
        console.error(error);
        res.status(500).json({ error: 'Failed to create invoice' });
    }
});

// PUT /api/invoices/:id/status
router.put('/:id/status', requireAdmin, async (req: Request, res: Response) => {
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }
    try {
        const result = await query(
            'UPDATE invoices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [status, req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update invoice' });
    }
});

export default router;
