import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aiReady, generateJson, stream } from '../src/modules/ai/gemini';

const answer = (text: string) => ({ candidates: [{ content: { parts: [{ text }] } }] });

const withFetch = async (fake: (url: string, options: any) => Response, run: () => Promise<void>) => {
    const real = global.fetch;
    global.fetch = (async (url: any, options: any) => fake(String(url), options)) as typeof fetch;
    try {
        await run();
    } finally {
        global.fetch = real;
    }
};

test('gemini moves to the next key on quota, keeps keys out of the URL, and parses answers', async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY_2;
    assert.equal(aiReady(), false);
    process.env.GEMINI_API_KEY = 'first';
    process.env.GEMINI_API_KEY_2 = 'second';
    const used: string[] = [];
    await withFetch(
        (url, options) => {
            assert.ok(!url.includes('first') && !url.includes('second'));
            used.push(options.headers['x-goog-api-key']);
            return used.length === 1 ? new Response('{}', { status: 429 }) : Response.json(answer('{"ok":true}'));
        },
        async () => assert.deepEqual(await generateJson('x', 10), { ok: true }),
    );
    assert.deepEqual(used, ['first', 'second']);
});

test('gemini does not retry a bad request, and reads a stream', async () => {
    let calls = 0;
    await withFetch(() => { calls += 1; return new Response('{}', { status: 400 }); }, async () => { await assert.rejects(generateJson('x', 10), /400/); });
    assert.equal(calls, 1);
    const events = ['Ha', 'lo'].map((text) => `data: ${JSON.stringify(answer(text))}\n\n`).join('');
    let out = '';
    await withFetch(() => new Response(events), () => stream([{ role: 'user', content: 'hi' }], { maxTokens: 10 }, (text) => { out += text; }));
    assert.equal(out, 'Halo');
});
