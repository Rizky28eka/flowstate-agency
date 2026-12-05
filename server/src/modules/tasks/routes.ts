import { Router, Request, Response } from 'express';
import { buildUpdate, dbError, isBlank } from '../../shared/utils/db';
import { query } from '../../shared/infra/database';
import { authMiddleware, requireStaff } from '../../shared/middleware/auth';

const router = Router();

router.use(authMiddleware, requireStaff);

// PUT /api/tasks/:id
router.put('/:id', async (req: Request, res: Response) => {
    if (req.body.title !== undefined && isBlank(req.body.title)) {
        return res.status(400).json({ error: 'Task title is required' });
    }
    const update = buildUpdate('tasks', ['title', 'description', 'status', 'priority', 'assigned_to', 'due_date', 'estimated_hours', 'actual_hours'], req.body, String(req.params.id));
    if (!update) {
        return res.status(400).json({ error: 'No fields to update' });
    }
    try {
        const result = await query(update.text, update.values);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        dbError(res, error, 'Failed to update task');
    }
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const result = await query('DELETE FROM tasks WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }
        res.json({ message: 'Task deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete task' });
    }
});

export default router;
