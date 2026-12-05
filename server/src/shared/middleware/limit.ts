import { NextFunction, Response } from 'express';
import { AuthRequest } from './auth';

// Per user, in memory: enough for one server process, and it resets on restart.
export const hourlyLimit = (max: number) => {
    const seen = new Map<number, number[]>();
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        const now = Date.now();
        const recent = (seen.get(req.userId!) ?? []).filter((at) => now - at < 3_600_000);
        if (recent.length >= max) {
            return res.status(429).json({ error: 'AI limit reached, try again later' });
        }
        seen.set(req.userId!, [...recent, now]);
        next();
    };
};
