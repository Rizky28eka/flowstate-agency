export const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export const normalizeEmail = (value: unknown) => text(value).toLowerCase();
