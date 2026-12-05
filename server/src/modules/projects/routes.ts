import { Router, Request, Response } from 'express';
import { buildUpdate, dbError, isBlank } from '../../shared/utils/db';
import { query } from '../../shared/infra/database';
import { authMiddleware, requireStaff, requireAdmin, AuthRequest } from '../../shared/middleware/auth';

const router = Router();

// Apply auth middleware to all project routes
router.use(authMiddleware, requireStaff);

// GET /api/projects
router.get('/', async (req: Request, res: Response) => {
    try {
        const result = await query(`
            SELECT p.*, u.name as client 
            FROM projects p 
            LEFT JOIN users u ON p.client_id = u.id 
            ORDER BY p.created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Database Error:', error);
        res.status(500).json({ error: 'Failed to fetch projects' });
    }
});

// GET /api/projects/:id
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const result = await query('SELECT p.*, u.name as client FROM projects p LEFT JOIN users u ON p.client_id = u.id WHERE p.id = $1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch project' });
    }
});

// POST /api/projects
router.post('/', async (req: Request, res: Response) => {
    const { name, description, client_id, status, progress, budget, start_date, end_date } = req.body;
    if (isBlank(name)) {
        return res.status(400).json({ error: 'Project name is required' });
    }
    try {
        const result = await query(
            `INSERT INTO projects 
            (name, description, client_id, status, progress, budget, start_date, end_date) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
            RETURNING *`,
            [name.trim(), description || null, client_id || null, status || 'In Progress', progress || 0, budget || null, start_date || null, end_date || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        dbError(res, error, 'Failed to create project');
    }
});

// PUT /api/projects/:id
router.put('/:id', async (req: Request, res: Response) => {
    if (req.body.name !== undefined && isBlank(req.body.name)) {
        return res.status(400).json({ error: 'Project name is required' });
    }
    const update = buildUpdate('projects', ['name', 'description', 'client_id', 'status', 'progress', 'budget', 'start_date', 'end_date'], req.body, String(req.params.id));
    if (!update) {
        return res.status(400).json({ error: 'No fields to update' });
    }
    try {
        const result = await query(update.text, update.values);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        dbError(res, error, 'Failed to update project');
    }
});

// DELETE /api/projects/:id
router.delete('/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
        const result = await query('DELETE FROM projects WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }
        res.json({ message: 'Project deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete project' });
    }
});

// GET /api/projects/:id/tasks
router.get('/:id/tasks', async (req: Request, res: Response) => {
    try {
        const result = await query(
            `SELECT t.*, u.name as assignee_name, u.avatar_url as assignee_avatar 
             FROM tasks t 
             LEFT JOIN users u ON t.assigned_to = u.id 
             WHERE t.project_id = $1 
             ORDER BY t.created_at DESC`,
            [req.params.id]
        );
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch tasks' });
    }
});

// POST /api/projects/:id/tasks
router.post('/:id/tasks', async (req: Request, res: Response) => {
    const { title, description, status, priority, assigned_to, due_date, estimated_hours } = req.body;
    if (isBlank(title)) {
        return res.status(400).json({ error: 'Task title is required' });
    }
    try {
        const result = await query(
            `INSERT INTO tasks 
            (project_id, title, description, status, priority, assigned_to, due_date, estimated_hours) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
            RETURNING *`,
            [req.params.id, title.trim(), description || null, status || 'To Do', priority || 'Medium', assigned_to || null, due_date || null, estimated_hours || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        dbError(res, error, 'Failed to create task');
    }
});

export default router;
