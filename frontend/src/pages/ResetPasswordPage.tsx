import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import { errorMessage } from '../services/format';

const ResetPasswordPage = () => {
    const [token] = useState(() => window.location.hash.slice(1));
    const [password, setPassword] = useState('');
    const [message, setMessage] = useState('');
    const [done, setDone] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await authAPI.resetPassword({ token, password });
            setDone(true);
            setMessage('Password baru tersimpan.');
        } catch (error) {
            setMessage(errorMessage(error, 'Gagal mengganti password'));
        }
    };

    return (
        <div className="min-h-screen grid place-items-center p-6">
            <form onSubmit={submit} className="w-full max-w-sm space-y-4 bg-white p-8 rounded-2xl border border-slate-200">
                <h1 className="text-2xl font-bold text-slate-900">Password baru</h1>
                {!done && (
                    <>
                        <label className="block text-sm font-medium text-slate-700">
                            Password (minimal 8 karakter)
                            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                        </label>
                        <button type="submit" disabled={!token} className="w-full py-2.5 bg-af-brand text-af-ink rounded-lg font-semibold disabled:opacity-60">Simpan</button>
                    </>
                )}
                {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
                <Link to="/login" className="block text-sm font-semibold underline">Ke halaman masuk</Link>
            </form>
        </div>
    );
};

export default ResetPasswordPage;
