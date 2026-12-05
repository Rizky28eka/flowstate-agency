import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { AddressInfo } from 'node:net';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret';

import { httpServer } from '../src/app';

let base = '';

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
            ...(role && { Authorization: `Bearer ${jwt.sign({ userId: 1, role }, secret)}` }),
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
    const status = (value: string) => call('PUT', `/quotations/${id}/status`, 'member', { status: value });

    assert.equal((await call('POST', `/quotations/${id}/convert`, 'member')).status, 409);
    assert.equal((await status('Accepted')).status, 409);
    assert.equal((await call('PUT', `/quotations/${id}`, 'member', { ...input, title: 'Q2' })).status, 200);
    assert.equal((await status('Sent')).status, 200);
    assert.equal((await call('PUT', `/quotations/${id}`, 'member', input)).status, 409);
    assert.equal((await status('Accepted')).status, 200);
    assert.equal((await call('POST', `/quotations/${id}/convert`, 'member')).status, 201);
    assert.equal((await call('POST', `/quotations/${id}/convert`, 'member')).status, 409);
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
