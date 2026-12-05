import Anthropic from '@anthropic-ai/sdk';

if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('[AI] ANTHROPIC_API_KEY not set — AI features will be unavailable');
}

export const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY || '',
});

export const AI_MODEL = 'claude-sonnet-4-5';

// The placeholder from .env.example counts as unset.
export const aiReady = () => {
    const key = process.env.ANTHROPIC_API_KEY ?? '';
    return key !== '' && !key.startsWith('sk-ant-your');
};
