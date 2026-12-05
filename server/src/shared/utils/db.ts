import { Response } from 'express';

// Postgres codes caused by bad input rather than a server fault.
const INPUT_ERRORS = ['22001', '22003', '22007', '22008', '22P02', '23502', '23503', '23514'];

export const dbError = (res: Response, error: unknown, message: string) => {
    if (INPUT_ERRORS.includes((error as { code?: string }).code ?? '')) {
        return res.status(400).json({ error: `${message}: invalid input` });
    }
    console.error(error);
    return res.status(500).json({ error: message });
};

// Builds a partial UPDATE from the allowed columns present in the body. Empty strings clear a column.
export const buildUpdate = (table: string, columns: string[], body: Record<string, unknown>, id: string) => {
    const present = columns.filter((column) => body[column] !== undefined);
    if (present.length === 0) return null;
    const assignments = present.map((column, index) => `${column} = $${index + 1}`);
    return {
        text: `UPDATE ${table} SET ${assignments.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${present.length + 1} RETURNING *`,
        values: [...present.map((column) => (body[column] === '' ? null : body[column])), id],
    };
};

export const isBlank = (value: unknown) => typeof value !== 'string' || !value.trim();
