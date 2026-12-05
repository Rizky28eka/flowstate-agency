// Gemini over plain HTTP. Keys come from GEMINI_API_KEY and GEMINI_API_KEY_2..9; the next one is tried only when a key
// is refused or out of quota, or the service fails.
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const keys = () =>
    ['', '_2', '_3', '_4', '_5', '_6', '_7', '_8', '_9'].map((suffix) => process.env[`GEMINI_API_KEY${suffix}`] ?? '').filter(Boolean);

export const aiReady = () => keys().length > 0;

const model = () => process.env.GEMINI_MODEL || 'gemini-2.5-flash';

export interface Turn {
    role: string;
    content: string;
}

interface Options {
    maxTokens: number;
    system?: string;
    json?: boolean;
}

const body = (turns: Turn[], { maxTokens, system, json }: Options) =>
    JSON.stringify({
        ...(system && { systemInstruction: { parts: [{ text: system }] } }),
        contents: turns.map((turn) => ({ role: turn.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(turn.content) }] })),
        generationConfig: {
            maxOutputTokens: maxTokens,
            ...(json && { responseMimeType: 'application/json' }),
            // Flash models would otherwise spend the output budget on hidden reasoning.
            ...(model().includes('flash') && { thinkingConfig: { thinkingBudget: 0 } }),
        },
    });

const call = async (action: string, payload: string) => {
    let last = 'no key configured';
    for (const key of keys()) {
        const response = await fetch(`${BASE}/${model()}:${action}`, {
            method: 'POST',
            // The key travels in a header so it never appears in a URL or a log.
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: payload,
            signal: AbortSignal.timeout(60_000),
        });
        if (response.ok) return response;
        last = `Gemini answered ${response.status}`;
        if (![401, 402, 403, 429].includes(response.status) && response.status < 500) break;
    }
    throw new Error(last);
};

const textOf = (data: any): string => (data?.candidates?.[0]?.content?.parts ?? []).map((part: any) => part.text ?? '').join('');

export const generate = async (turns: Turn[], options: Options) => {
    const text = textOf(await (await call('generateContent', body(turns, options))).json());
    if (!text) throw new Error('Gemini returned no text');
    return text;
};

export const generateJson = async (prompt: string, maxTokens: number) =>
    JSON.parse((await generate([{ role: 'user', content: prompt }], { maxTokens, json: true })).trim());

export const stream = async (turns: Turn[], options: Options, onText: (text: string) => void) => {
    const response = await call('streamGenerateContent?alt=sse', body(turns, options));
    const decoder = new TextDecoder();
    let buffer = '';
    for await (const chunk of response.body as any) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop()!;
        for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const text = textOf(JSON.parse(line.slice(6)));
            if (text) onText(text);
        }
    }
};
