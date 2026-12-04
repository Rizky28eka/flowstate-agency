import { useState } from 'react';
import { X, Sparkles, Loader2, Clock, DollarSign, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { aiAPI } from '../../services/api';

interface ScopeResult {
    tasks: { title: string; description: string; estimated_hours: number; priority: string }[];
    budget_estimate: { min: number; max: number; currency: string; breakdown: string };
    timeline: { weeks: number; phases: { name: string; duration_weeks: number }[] };
    risks: string[];
}

interface AIScopeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApply?: (tasks: ScopeResult['tasks']) => void;
}

const PRIORITY_COLORS: Record<string, string> = {
    Low: 'bg-slate-100 text-slate-600',
    Medium: 'bg-blue-100 text-blue-700',
    High: 'bg-orange-100 text-orange-700',
    Urgent: 'bg-red-100 text-red-700',
};

export function AIScopeModal({ isOpen, onClose, onApply }: AIScopeModalProps) {
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ScopeResult | null>(null);
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleGenerate = async () => {
        if (!description.trim()) return;
        setLoading(true);
        setError('');
        setResult(null);
        try {
            const res = await aiAPI.scopeProject(description);
            setResult(res.data);
        } catch {
            setError('Gagal generate scope. Pastikan ANTHROPIC_API_KEY sudah diset.');
        } finally {
            setLoading(false);
        }
    };

    const totalHours = result?.tasks.reduce((s, t) => s + t.estimated_hours, 0) ?? 0;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-indigo-50 to-violet-50">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900">AI Project Scoping</h2>
                            <p className="text-xs text-slate-500">Generate breakdown otomatis dari deskripsi project</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Input */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Deskripsi Project
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Contoh: Buat website e-commerce untuk toko fashion dengan fitur katalog produk, keranjang belanja, payment gateway Midtrans, dan dashboard admin..."
                            rows={4}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                        />
                        <button
                            onClick={handleGenerate}
                            disabled={!description.trim() || loading}
                            className="mt-3 flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-all shadow-sm"
                        >
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                            {loading ? 'Generating...' : 'Generate Scope'}
                        </button>
                    </div>

                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {result && (
                        <>
                            {/* Summary Cards */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-indigo-50 rounded-xl p-4">
                                    <Clock className="w-5 h-5 text-indigo-600 mb-1" />
                                    <p className="text-xs text-indigo-500 font-medium">Total Estimasi</p>
                                    <p className="text-xl font-bold text-indigo-700">{totalHours}h</p>
                                </div>
                                <div className="bg-green-50 rounded-xl p-4">
                                    <DollarSign className="w-5 h-5 text-green-600 mb-1" />
                                    <p className="text-xs text-green-500 font-medium">Budget Range</p>
                                    <p className="text-sm font-bold text-green-700">
                                        Rp {(result.budget_estimate.min / 1e6).toFixed(0)}-{(result.budget_estimate.max / 1e6).toFixed(0)}jt
                                    </p>
                                </div>
                                <div className="bg-violet-50 rounded-xl p-4">
                                    <Clock className="w-5 h-5 text-violet-600 mb-1" />
                                    <p className="text-xs text-violet-500 font-medium">Timeline</p>
                                    <p className="text-xl font-bold text-violet-700">{result.timeline.weeks} minggu</p>
                                </div>
                            </div>

                            {/* Tasks */}
                            <div>
                                <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                                    Tasks Breakdown ({result.tasks.length} tasks)
                                </h3>
                                <div className="space-y-2">
                                    {result.tasks.map((task, i) => (
                                        <div key={i} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                                            <div className="flex-1">
                                                <p className="text-sm font-medium text-slate-900">{task.title}</p>
                                                {task.description && (
                                                    <p className="text-xs text-slate-500 mt-0.5">{task.description}</p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                <span className="text-xs text-slate-500">{task.estimated_hours}h</span>
                                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[task.priority] || 'bg-slate-100 text-slate-600'}`}>
                                                    {task.priority}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Phases */}
                            <div>
                                <h3 className="font-semibold text-slate-900 mb-3">Timeline Phases</h3>
                                <div className="flex gap-2 flex-wrap">
                                    {result.timeline.phases.map((phase, i) => (
                                        <div key={i} className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs">
                                            <span className="font-medium text-slate-700">{phase.name}</span>
                                            <span className="text-slate-400 ml-1">({phase.duration_weeks}w)</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Risks */}
                            {result.risks.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                                        Potensi Risiko
                                    </h3>
                                    <ul className="space-y-1.5">
                                        {result.risks.map((risk, i) => (
                                            <li key={i} className="text-sm text-amber-700 bg-amber-50 px-3 py-2 rounded-lg border border-amber-100">
                                                {risk}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                {result && onApply && (
                    <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
                        <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">
                            Tutup
                        </button>
                        <button
                            onClick={() => { onApply(result.tasks); onClose(); }}
                            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium transition-colors"
                        >
                            Gunakan Tasks Ini
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
