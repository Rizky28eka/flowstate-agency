import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { ArrowLeft, Lock, Mail, User, AlertCircle } from 'lucide-react';

const AuthPage = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const { login, register, isLoading } = useAuth();
    const [canRegister, setCanRegister] = useState(false);
    const [canReset, setCanReset] = useState(false);
    const [notice, setNotice] = useState('');

    useEffect(() => {
        authAPI.getConfig().then((response) => {
            setCanRegister(response.data.registration);
            setCanReset(response.data.passwordReset);
        }).catch(() => setCanRegister(false));
    }, []);

    const forgot = async () => {
        if (!email) return setError('Isi email dulu, lalu klik Lupa password.');
        setError('');
        await authAPI.forgotPassword(email).catch(() => undefined);
        setNotice('Bila email itu terdaftar, tautan reset sudah dikirim.');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        try {
            if (isLogin) {
                await login(email, password);
            } else {
                if (!name.trim()) {
                    setError('Name is required');
                    return;
                }
                await register(email, password, name);
            }
        } catch (err) {
            setError((err as { message?: string }).message || 'An error occurred');
        }
    };

    return (
        <div className="min-h-screen grid md:grid-cols-2 bg-white">

            {/* Left Side - Visual */}
            <div className="hidden md:flex relative bg-af-ink text-white flex-col justify-between p-12 overflow-hidden">
                <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-af-brand/15 rounded-full blur-[80px] -z-0 translate-y-1/2 -translate-x-1/4" />

                <div className="relative z-10">
                    <Link to="/" className="flex items-center gap-1.5 text-white/50 hover:text-white transition-colors mb-10 w-fit text-sm">
                        <ArrowLeft className="w-4 h-4" />
                        Back to Home
                    </Link>
                    <div className="flex items-center gap-2.5">
                        <svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M16 2L28.1244 9V23L16 30L3.87564 23V9L16 2Z" fill="var(--color-af-brand)" />
                            <path d="M16 10L21 13V19L16 22L11 19V13L16 10Z" fill="var(--color-af-ink)" />
                        </svg>
                        <span className="text-xl font-bold tracking-tight">AgencyFlow</span>
                    </div>
                </div>

                <p className="relative z-10 text-2xl font-medium leading-relaxed">
                    Penawaran, proyek, task, dan tagihan dalam satu tempat, dengan portal terpisah untuk klien.
                </p>

                <div className="relative z-10 text-sm text-slate-500">
                    © 2026 AgencyFlow
                </div>
            </div>

            {/* Right Side - Form */}
            <div className="flex items-center justify-center p-6 sm:p-12">
                <div className="w-full max-w-md space-y-8">
                    <div className="text-center">
                        <h2 className="text-3xl font-bold text-slate-900">
                            {isLogin ? 'Welcome back' : 'Create an account'}
                        </h2>
                        <p className="mt-2 text-slate-600">
                            {isLogin ? 'Enter your details to access your dashboard' : 'Fill in your details to create an account'}
                        </p>
                    </div>

                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-red-800">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        {!isLogin && (
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-700">Full Name</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-af-brand/40 focus:border-af-brand outline-none transition-all"
                                        placeholder="John Doe"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-af-brand/40 focus:border-af-brand outline-none transition-all"
                                    placeholder="name@company.com"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-af-brand/40 focus:border-af-brand outline-none transition-all"
                                    placeholder="••••••••"
                                    minLength={8}
                                />
                            </div>
                            {!isLogin && (
                                <p className="text-xs text-slate-500">Must be at least 8 characters</p>
                            )}
                        </div>

                        {isLogin && (
                            <p className="text-sm text-slate-600">
                                {canReset ? (
                                    <button type="button" onClick={forgot} className="font-semibold underline underline-offset-2">Lupa password?</button>
                                ) : (
                                    'Lupa password? Minta admin menggantinya.'
                                )}
                                {notice && <span role="status" className="mt-2 block">{notice}</span>}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-2.5 bg-af-brand hover:bg-af-branddim text-af-ink rounded-lg font-semibold transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                isLogin ? 'Sign In' : 'Create Account'
                            )}
                        </button>
                    </form>

                    {canRegister && (
                        <p className="text-center text-sm text-slate-600">
                            {isLogin ? "Don't have an account? " : "Already have an account? "}
                            <button
                                onClick={() => {
                                    setIsLogin(!isLogin);
                                    setError('');
                                }}
                                className="font-semibold text-af-ink underline underline-offset-2 hover:opacity-70 transition-opacity"
                            >
                                {isLogin ? 'Sign up' : 'Log in'}
                            </button>
                        </p>
                    )}

                    {import.meta.env.DEV && isLogin && (
                        <div className="text-center">
                            <p className="text-sm text-slate-600 mb-2">Demo Credentials:</p>
                            <div className="text-xs text-slate-500 space-y-1">
                                <p>Email: <code className="bg-slate-100 px-2 py-0.5 rounded">admin@agencyflow.com</code></p>
                                <p>Password: <code className="bg-slate-100 px-2 py-0.5 rounded">admin123</code></p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
