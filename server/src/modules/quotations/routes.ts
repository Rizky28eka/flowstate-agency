import { Router, Request, Response } from 'express';
import { buildUpdate, dbError, isBlank } from '../../shared/utils/db';
import { query } from '../../shared/infra/database';
import { authMiddleware, requireStaff, requireAdmin, AuthRequest } from '../../shared/middleware/auth';

const router = Router();

router.use(authMiddleware, requireStaff);

// GET /api/quotations
router.get('/', async (req: Request, res: Response) => {
    try {
        const result = await query(`
            SELECT q.*, u.name as client_name 
            FROM quotations q 
            LEFT JOIN users u ON q.client_id = u.id 
            ORDER BY q.created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch quotations' });
    }
});

const FIELDS = ['client_id', 'title', 'description', 'amount'];

const invalid = (body: Record<string, unknown>) =>
    !body.client_id || isBlank(body.title) || !(Number(body.amount) > 0);

// POST /api/quotations
router.post('/', async (req: Request, res: Response) => {
    if (invalid(req.body)) {
        return res.status(400).json({ error: 'Client, title and a positive amount are required' });
    }
    const { client_id, title, description, amount } = req.body;
    try {
        const result = await query(
            'INSERT INTO quotations (client_id, title, description, amount) VALUES ($1, $2, $3, $4) RETURNING *',
            [client_id, title.trim(), description || null, amount]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        dbError(res, error, 'Failed to create quotation');
    }
});

// PUT /api/quotations/:id
router.put('/:id', async (req: Request, res: Response) => {
    if (invalid(req.body)) {
        return res.status(400).json({ error: 'Client, title and a positive amount are required' });
    }
    const update = buildUpdate('quotations', FIELDS, req.body, String(req.params.id))!;
    try {
        const result = await query(update.text.replace('RETURNING', "AND status = 'Draft' RETURNING"), update.values);
        if (result.rows.length === 0) {
            return res.status(409).json({ error: 'Only draft quotations can be edited' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        dbError(res, error, 'Failed to update quotation');
    }
});

// DELETE /api/quotations/:id
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const result = await query("DELETE FROM quotations WHERE id = $1 AND status IN ('Draft', 'Rejected') RETURNING id", [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(409).json({ error: 'Only draft or rejected quotations can be deleted' });
        }
        res.status(204).end();
    } catch (error) {
        dbError(res, error, 'Failed to delete quotation');
    }
});

// PUT /api/quotations/:id/status
router.put('/:id/status', async (req: AuthRequest, res: Response) => {
    const previous: Record<string, string> = { Sent: 'Draft', Accepted: 'Sent', Rejected: 'Sent' };
    const { status } = req.body;
    if (!previous[status]) {
        return res.status(400).json({ error: 'Invalid status' });
    }
    // The decision belongs to the client (portal). Staff send; only an administrator may record a decision for them.
    if (status !== 'Sent' && !['superadmin', 'admin'].includes(req.userRole ?? '')) {
        return res.status(403).json({ error: 'Only an administrator can record the client decision' });
    }
    try {
        const result = await query(
            'UPDATE quotations SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND status = $3 RETURNING *',
            [status, req.params.id, previous[status]]
        );
        if (result.rows.length === 0) {
            return res.status(409).json({ error: `Only ${previous[status]} quotations can become ${status}` });
        }
        res.json(result.rows[0]);
    } catch (error) {
        dbError(res, error, 'Failed to update quotation status');
    }
});

// POST /api/quotations/:id/convert
router.post('/:id/convert', requireAdmin, async (req: Request, res: Response) => {
    try {
        // One locking statement, so a quotation can never produce two projects.
        const result = await query(
            `WITH source AS (
                SELECT id, title, description, client_id, amount FROM quotations
                WHERE id = $1 AND status = 'Accepted' AND project_id IS NULL
                FOR UPDATE
            ), created AS (
                INSERT INTO projects (name, description, client_id, status, budget)
                SELECT title, description, client_id, 'In Progress', amount FROM source
                RETURNING *
            ), linked AS (
                UPDATE quotations SET project_id = created.id, updated_at = CURRENT_TIMESTAMP
                FROM created WHERE quotations.id = $1
            )
            SELECT * FROM created`,
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(409).json({ error: 'Only accepted quotations without a project can be converted' });
        }
        res.status(201).json({ message: 'Converted successfully', project: result.rows[0] });
    } catch (error) {
        dbError(res, error, 'Failed to convert quotation to project');
    }
});

export default router;
