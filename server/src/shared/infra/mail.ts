// Resend over plain HTTP. Without both variables the password-reset feature stays switched off.
export const mailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.APP_URL);

export const sendMail = async (to: string, subject: string, text: string) => {
    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text }),
        signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Mail provider answered ${response.status}`);
};
