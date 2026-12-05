// The API returns Postgres decimals as strings.
export const rupiah = (value: number | string | null | undefined) => `Rp ${Number(value ?? 0).toLocaleString('id-ID')}`;

export const errorMessage = (error: unknown, fallback: string) =>
    (error as { response?: { data?: { error?: string } } }).response?.data?.error || fallback;
