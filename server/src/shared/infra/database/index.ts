import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err);
    process.exit(-1);
});

export const query = async (text: string, params?: any[]) => {
    try {
        const start = Date.now();
        const res = await pool.query(text, params);
        if (process.env.NODE_ENV === 'development') console.log('executed query', { text, duration: Date.now() - start, rows: res.rowCount });
        return res;
    } catch (error) {
        // Postgres puts the offending row in `detail`; keep personal data out of every later log.
        delete (error as { detail?: string }).detail;
        console.error('Error executing query', { code: (error as { code?: string }).code, message: (error as Error).message });
        throw error;
    }
};
export const getClient = () => pool.connect();
