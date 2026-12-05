import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { AddressInfo } from 'node:net';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret';
process.env.ALLOW_REGISTRATION = 'true';

import { httpServer } from '../src/app';

let base = '';

// Seeded user ids from schema.sql.
const SEEDED: Record<string, number> = { superadmin: 1, admin: 2, member: 3, client: 5 };

before(async () => {
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    base = `http://localhost:${(httpServer.address() as AddressInfo).port}/api`;
});

after(() => {
    httpServer.close();
    setImmediate(() => process.exit());
});

const call = (method: string, path: string, role?: string, body?: object, secret = 'test-secret') =>
    fetch(base + path, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(role && { Authorization: `Bearer ${jwt.sign({ userId: SEEDED[role] }, secret)}` }),
        },
        body: body && JSON.stringify(body),
    });

test('registration ignores a requested role', async () => {
    const response = await call('POST', '/auth/register', undefined, {
        email: `attacker-${Date.now()}@example.com`,
        password: 'password123',
        name: 'Attacker',
        role: 'superadmin',
    });

    assert.equal(response.status, 201);
    assert.equal(((await response.json()) as { user: { role: string } }).user.role, 'client');
});

test('clients cannot reach staff routes', async () => {
    for (const path of ['/projects', '/clients', '/invoices', '/quotations', '/users', '/tasks/1/timer/status']) {
        assert.equal((await call('GET', path, 'client')).status, 403, path);
    }
    assert.equal((await call('POST', '/ai/chat', 'client', {})).status, 403);
});

test('members cannot perform admin actions', async () => {
    assert.equal((await call('POST', '/clients', 'member', {})).status, 403);
    assert.equal((await call('POST', '/invoices', 'member', {})).status, 403);
    assert.equal((await call('DELETE', '/projects/1', 'member')).status, 403);
});

test('members can read projects', async () => {
    assert.equal((await call('GET', '/projects', 'member')).status, 200);
});

test('tokens signed with the old fallback secret are rejected', async () => {
    assert.equal((await call('GET', '/projects', 'superadmin', undefined, 'supersecretkey')).status, 401);
});

test('invoices take the client from the project and can be marked paid', async () => {
    const number = `INV-TEST-${Date.now()}`;
    const input = { project_id: 1, client_id: 999, invoice_number: number, amount: 1000, due_date: '2027-01-01' };

    const created = await call('POST', '/invoices', 'admin', input);
    assert.equal(created.status, 201);
    const invoice = (await created.json()) as { id: number; client_id: number };
    assert.equal(invoice.client_id, 5);

    assert.equal((await call('POST', '/invoices', 'admin', input)).status, 409);
    assert.equal((await call('PUT', `/invoices/${invoice.id}/status`, 'admin', { status: 'Nope' })).status, 400);
    assert.equal((await call('PUT', `/invoices/${invoice.id}/status`, 'admin', { status: 'Paid' })).status, 200);
});

test('clients can be created, edited and deleted while unused', async () => {
    const email = `client-${Date.now()}@example.com`;
    const created = await call('POST', '/clients', 'admin', { name: 'New', email });
    assert.equal(created.status, 201);
    const { id } = (await created.json()) as { id: number };

    assert.equal((await call('PUT', `/clients/${id}`, 'admin', { name: 'Renamed', email })).status, 200);
    assert.equal((await call('DELETE', `/clients/${id}`, 'admin')).status, 204);
    assert.equal((await call('DELETE', '/clients/5', 'admin')).status, 409);
});

test('quotations follow draft, sent, accepted and convert only once', async () => {
    const input = { client_id: 5, title: 'Q', description: 'd', amount: 10 };
    const created = await call('POST', '/quotations', 'member', input);
    const { id } = (await created.json()) as { id: number };
    const status = (value: string, role = 'admin') => call('PUT', `/quotations/${id}/status`, role, { status: value });

    assert.equal((await call('POST', `/quotations/${id}/convert`, 'admin')).status, 409);
    assert.equal((await status('Accepted')).status, 409);
    assert.equal((await call('PUT', `/quotations/${id}`, 'member', { ...input, title: 'Q2' })).status, 200);
    assert.equal((await status('Sent', 'member')).status, 200);
    assert.equal((await call('PUT', `/quotations/${id}`, 'member', input)).status, 409);
    assert.equal((await status('Accepted', 'member')).status, 403);
    assert.equal((await status('Accepted')).status, 200);
    assert.equal((await call('POST', `/quotations/${id}/convert`, 'member')).status, 403);
    assert.equal((await call('POST', `/quotations/${id}/convert`, 'admin')).status, 201);
    assert.equal((await call('POST', `/quotations/${id}/convert`, 'admin')).status, 409);
    assert.equal((await call('DELETE', `/quotations/${id}`, 'member')).status, 409);
});

test('projects and tasks validate input and update partially', async () => {
    assert.equal((await call('POST', '/projects', 'member', { name: ' ' })).status, 400);
    const created = await call('POST', '/projects', 'member', { name: 'P', client_id: 5, budget: 100 });
    const project = (await created.json()) as { id: number };

    const updated = await call('PUT', `/projects/${project.id}`, 'member', { progress: 40 });
    assert.equal(((await updated.json()) as { name: string }).name, 'P');
    assert.equal((await call('PUT', `/projects/${project.id}`, 'member', { progress: 400 })).status, 400);

    const task = await call('POST', `/projects/${project.id}/tasks`, 'member', { title: 'T', assigned_to: 3, due_date: '' });
    assert.equal(task.status, 201);
    const { id, assigned_to } = (await task.json()) as { id: number; assigned_to: number };
    assert.equal(assigned_to, 3);
    assert.equal((await call('PUT', `/tasks/${id}`, 'member', { assigned_to: '' })).status, 200);
    assert.equal((await call('PUT', `/tasks/${id}`, 'member', { status: 'Nope' })).status, 400);
    assert.equal((await call('DELETE', `/tasks/${id}`, 'member')).status, 200);
});

test('admins manage staff, and role changes apply to existing tokens', async () => {
    const input = { name: 'Staff', email: `staff-${Date.now()}@example.com`, password: 'password123', role: 'member' };
    assert.equal((await call('POST', '/users', 'member', input)).status, 403);
    assert.equal((await call('POST', '/users', 'admin', { ...input, role: 'superadmin' })).status, 403);

    const created = await call('POST', '/users', 'admin', input);
    assert.equal(created.status, 201);
    const { id } = (await created.json()) as { id: number };
    const token = jwt.sign({ userId: id, role: 'superadmin' }, 'test-secret');
    const projects = () => fetch(`${base}/projects`, { headers: { Authorization: `Bearer ${token}` } });

    assert.equal((await projects()).status, 200);
    await call('PUT', `/users/${id}`, 'admin', { role: 'client', is_active: true });
    assert.equal((await projects()).status, 403);
    await call('PUT', `/users/${id}`, 'admin', { role: 'member', is_active: false });
    assert.equal((await projects()).status, 401);

    assert.equal((await call('PUT', '/users/1', 'admin', { role: 'member', is_active: true })).status, 403);
    assert.equal((await call('PUT', '/users/2', 'admin', { role: 'member', is_active: true })).status, 409);
    assert.equal((await call('PUT', `/users/${id}/password`, 'admin', { password: 'short' })).status, 400);
});

test('users change their own password only with the current one', async () => {
    const email = `self-${Date.now()}@example.com`;
    const registered = await call('POST', '/auth/register', undefined, { email, password: 'password123', name: 'Self' });
    const { token } = (await registered.json()) as { token: string };
    const change = (current_password: string) =>
        fetch(`${base}/auth/password`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ current_password, new_password: 'password456' }),
        });

    assert.equal((await change('wrong')).status, 400);
    // token times are whole seconds
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const changed = await change('password123');
    assert.equal(changed.status, 200);
    const fresh = ((await changed.json()) as { token: string }).token;
    const me = (value: string) => fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${value}` } });
    assert.equal((await me(token)).status, 401);
    assert.equal((await me(fresh)).status, 200);
    assert.equal((await call('POST', '/auth/login', undefined, { email: email.toUpperCase(), password: 'password456' })).status, 200);
});

test('clients see and decide only their own sent quotations', async () => {
    assert.equal((await call('GET', '/portal', 'member')).status, 403);

    const make = async (client_id: number) => {
        const created = await call('POST', '/quotations', 'member', { client_id, title: 'Portal', description: '', amount: 10 });
        return ((await created.json()) as { id: number }).id;
    };
    const mine = await make(5);
    const theirs = await make(6);
    const decide = (id: number) => call('PUT', `/portal/quotations/${id}`, 'client', { status: 'Accepted' });

    assert.equal((await decide(mine)).status, 404);
    await call('PUT', `/quotations/${mine}/status`, 'member', { status: 'Sent' });
    await call('PUT', `/quotations/${theirs}/status`, 'member', { status: 'Sent' });

    const portal = (await (await call('GET', '/portal', 'client')).json()) as { quotations: { id: number }[] };
    const ids = portal.quotations.map((q) => q.id);
    assert.ok(ids.includes(mine));
    assert.ok(!ids.includes(theirs));

    assert.equal((await decide(theirs)).status, 404);
    assert.equal((await decide(mine)).status, 200);
});

test('public registration is closed unless opened, and bad types do not crash the server', async () => {
    process.env.ALLOW_REGISTRATION = '';
    const response = await call('POST', '/auth/register', undefined, { email: 'x@example.com', password: 'password123', name: 'X' });
    process.env.ALLOW_REGISTRATION = 'true';
    assert.equal(response.status, 403);
    assert.equal((await call('POST', '/clients', 'admin', { name: 5, email: {} })).status, 400);
    assert.equal((await call('POST', '/invoices', 'admin', { project_id: 1, invoice_number: 5, amount: 1, due_date: '2027-01-01' })).status, 400);
});

test('password reset links work once and end older sessions', async () => {
    const email = `reset-${Date.now()}@example.com`;
    const registered = await call('POST', '/auth/register', undefined, { email, password: 'password123', name: 'Reset' });
    const { token } = (await registered.json()) as { token: string };
    assert.equal((await call('POST', '/auth/forgot', undefined, { email })).status, 503);

    Object.assign(process.env, { RESEND_API_KEY: 'test', EMAIL_FROM: 'test@example.com', APP_URL: 'http://app.test' });
    const realFetch = global.fetch;
    let sent = '';
    global.fetch = (async (url: any, options: any) => {
        if (!String(url).startsWith('https://api.resend.com')) return realFetch(url, options);
        sent = JSON.parse(options.body).text;
        return new Response('{}');
    }) as typeof fetch;
    try {
        assert.equal((await call('POST', '/auth/forgot', undefined, { email: 'nobody@example.com' })).status, 204);
        await new Promise((resolve) => setTimeout(resolve, 1100));
        assert.equal((await call('POST', '/auth/forgot', undefined, { email })).status, 204);
        for (let i = 0; i < 50 && !sent; i += 1) await new Promise((resolve) => setTimeout(resolve, 100));
        const link = sent.match(/reset-password#([a-f0-9]{64})/)?.[1];
        assert.ok(link);
        assert.equal((await call('POST', '/auth/reset', undefined, { token: link, password: 'password789' })).status, 204);
        assert.equal((await call('POST', '/auth/reset', undefined, { token: link, password: 'password000' })).status, 400);
        assert.equal((await call('POST', '/auth/login', undefined, { email, password: 'password789' })).status, 200);
        assert.equal((await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })).status, 401);
    } finally {
        global.fetch = realFetch;
        delete process.env.RESEND_API_KEY;
    }
});
