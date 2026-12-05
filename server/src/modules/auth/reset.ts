import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { Router, Request, Response } from 'express';
import { query } from '../../shared/infra/database';
import { mailReady, sendMail } from '../../shared/infra/mail';
import { dbError } from '../../shared/utils/db';
import { normalizeEmail, text } from '../../shared/utils/input';
import { isStrongEnough, PASSWORD_RULE, SET_PASSWORD } from '../../shared/utils/password';

const router = Router();
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

// POST /api/auth/forgot — same answer whether or not the address exists.
router.post('/forgot', async (req: Request, res: Response) => {
    if (!mailReady()) return res.status(503).json({ error: 'Password reset by email is not set up. Ask your administrator.' });
    res.status(204).end();
    try {
        const found = await query('SELECT id, email FROM users WHERE lower(email) = $1 AND is_active', [normalizeEmail(req.body.email)]);
        if (found.rows.length === 0) return;
        const { id, email } = found.rows[0];
        // At most one live link per account, and not more than one a minute.
        const recent = await query("SELECT 1 FROM password_resets WHERE user_id = $1 AND created_at > CURRENT_TIMESTAMP - INTERVAL '1 minute'", [id]);
        if (recent.rows.length > 0) return;
        const token = randomBytes(32).toString('hex');
        await query('DELETE FROM password_resets WHERE user_id = $1', [id]);
        await query("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '30 minutes')", [id, digest(token)]);
        // The token sits in the fragment, so it never reaches server logs.
        await sendMail(email, 'Reset password AgencyFlow', `Buka tautan ini dalam 30 menit untuk membuat password baru:\n${process.env.APP_URL}/reset-password#${token}\n\nAbaikan email ini bila kamu tidak memintanya.`);
    } catch (error) {
        console.error('Password reset request failed:', (error as Error).message);
    }
});

// POST /api/auth/reset
router.post('/reset', async (req: Request, res: Response) => {
    const { password } = req.body;
    if (!isStrongEnough(password)) return res.status(400).json({ error: PASSWORD_RULE });
    try {
        const hash = await bcrypt.hash(password, 10);
        // Deleting first makes the link single use even under concurrent requests.
        const used = await query('DELETE FROM password_resets WHERE token_hash = $1 AND expires_at > CURRENT_TIMESTAMP RETURNING user_id', [digest(text(req.body.token))]);
        if (used.rows.length === 0) return res.status(400).json({ error: 'This link is invalid or has expired' });
        await query(SET_PASSWORD, [hash, used.rows[0].user_id]);
        res.status(204).end();
    } catch (error) {
        dbError(res, error, 'Failed to reset password');
    }
});

export default router;
