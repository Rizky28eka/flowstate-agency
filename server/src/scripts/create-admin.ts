import bcrypt from 'bcryptjs';
import { query } from '../shared/infra/database';
import { normalizeEmail, text } from '../shared/utils/input';
import { isStrongEnough, PASSWORD_RULE, SET_PASSWORD } from '../shared/utils/password';

// Creates a superadmin, or promotes an existing account and sets its password.
// ADMIN_EMAIL=... ADMIN_NAME=... ADMIN_PASSWORD=... node dist/scripts/create-admin.js
const main = async () => {
    const email = normalizeEmail(process.env.ADMIN_EMAIL);
    const name = text(process.env.ADMIN_NAME);
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !name) throw new Error('ADMIN_EMAIL and ADMIN_NAME are required');
    if (!isStrongEnough(password)) throw new Error(PASSWORD_RULE);
    const hash = await bcrypt.hash(password, 10);
    const found = await query('SELECT id FROM users WHERE lower(email) = $1', [email]);
    if (found.rows.length > 0) {
        await query(SET_PASSWORD, [hash, found.rows[0].id]);
        await query("UPDATE users SET role = 'superadmin', is_active = TRUE WHERE id = $1", [found.rows[0].id]);
    } else {
        await query("INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, 'superadmin')", [email, hash, name]);
    }
    console.log('Superadmin ready');
    process.exit(0);
};

main().catch((error) => {
    console.error((error as Error).message);
    process.exit(1);
});
