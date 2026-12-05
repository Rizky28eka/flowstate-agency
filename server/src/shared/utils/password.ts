export const PASSWORD_RULE = 'Password must be at least 8 characters';

export const isStrongEnough = (password: unknown): password is string => typeof password === 'string' && password.length >= 8;
