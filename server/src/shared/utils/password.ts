export const PASSWORD_RULE = 'Password must be at least 8 characters';

export const isStrongEnough = (password: unknown): password is string => typeof password === 'string' && password.length >= 8;

// Whole seconds, to match the token's issue time. Sessions issued before this moment stop working.
export const SET_PASSWORD =
    "UPDATE users SET password_hash = $1, password_changed_at = date_trunc('second', CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP WHERE id = $2";
