import { useState } from 'react';
import { X, Sparkles, Loader2, AlertTriangle } from 'lucide-react';
import { aiAPI } from '../../services/api';

interface PriorityItem {
    task_id: number;
    title: string;
    recommended_priority: 'Urgent' | 'High' | 'Medium' | 'Low';
    reason: string;
    action: string;
}

interface PrioritizeResult {
    prioritized: PriorityItem[];
    summary: string;
    warnings: string[];
}

interface AIPrioritizeModalProps {
    isOpen: boolean;
    onClose: () => void;
    projectId?: number;
}

const PRIORITY_STYLES: Record<string, string> = {
    Urgent: 'bg-red-100 text-red-700 border-red-200',
    High: 'bg-orange-100 text-orange-700 border-orange-200',
    Medium: 'bg-blue-100 text-blue-700 border-blue-200',
    Low: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function AIPrioritizeModal({ isOpen, onClose, projectId }: AIPrioritizeModalProps) {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<PrioritizeResult | null>(null);
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleAnalyze = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await aiAPI.prioritizeTasks(projectId);
            setResult(res.data);
        } catch {
            setError('Gagal analyze tasks.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-violet-50 to-purple-50">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900">AI Task Prioritization</h2>
                            <p className="text-xs text-slate-500">
                                {projectId ? 'Rekomendasi prioritas untuk project ini' : 'Rekomendasi prioritas semua task aktif'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-5">
                    {!result && !loading && (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-violet-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Sparkles className="w-8 h-8 text-violet-500" />
                            </div>
                            <p className="text-slate-600 font-medium mb-2">Analisis prioritas task dengan AI</p>
                            <p className="text-slate-400 text-sm mb-6 max-w-sm mx-auto">AI akan menganalisis deadline, status project, dan beban kerja tim untuk merekomendasikan urutan prioritas terbaik.</p>
                            <button
                                onClick={handleAnalyze}
                                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white rounded-xl font-medium transition-all shadow-sm"
                            >
                                <Sparkles className="w-5 h-5" />
                                Analyze Tasks
                            </button>
                        </div>
                    )}

                    {loading && (
                        <div className="flex flex-col items-center justify-center py-12 gap-3">
                            <Loader2 className="w-10 h-10 animate-spin text-violet-400" />
                            <p className="text-slate-500 text-sm">AI sedang menganalisis semua task...</p>
                        </div>
                    )}

                    {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">{error}</div>}

                    {result && (
                        <>
                            {/* Summary */}
                            <div className="bg-violet-50 border border-violet-100 rounded-xl p-4">
                                <p className="text-sm text-violet-800 leading-relaxed">{result.summary}</p>
                            </div>

                            {/* Warnings */}
                            {result.warnings.length > 0 && (
                                <div className="space-y-2">
                                    {result.warnings.map((w, i) => (
                                        <div key={i} className="flex gap-2.5 bg-amber-50 border border-amber-100 rounded-xl p-3 text-sm">
                                            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                            <p className="text-amber-700">{w}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Prioritized Tasks */}
                            <div>
                                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                                    Rekomendasi Prioritas ({result.prioritized.length} tasks)
                                </h3>
                                <div className="space-y-3">
                                    {result.prioritized.map((item, i) => (
                                        <div key={item.task_id} className="flex gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
                                            <div className="w-6 h-6 bg-slate-200 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-slate-600">
                                                {i + 1}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <p className="text-sm font-medium text-slate-900 truncate">{item.title}</p>
                                                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium flex-shrink-0 ${PRIORITY_STYLES[item.recommended_priority]}`}>
                                                        {item.recommended_priority}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-500 mb-1.5">{item.reason}</p>
                                                <p className="text-xs text-indigo-600 font-medium flex gap-1">
                                                    <span className="text-indigo-400">→</span> {item.action}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
                    {result ? (
                        <button
                            onClick={handleAnalyze}
                            disabled={loading}
                            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700"
                        >
                            <Sparkles className="w-4 h-4" /> Re-analyze
                        </button>
                    ) : <div />}
                    <button
                        onClick={onClose}
                        className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-sm font-medium transition-colors"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
}
