import { useState } from 'react';
import { X, Sparkles, Loader2, Download, TrendingUp, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { aiAPI } from '../../services/api';

interface ReportResult {
    project_name: string;
    generated_at: string;
    executive_summary: string;
    sections: { title: string; content: string }[];
    accomplishments: string[];
    in_progress: string[];
    upcoming: string[];
    risks: string[];
    recommendations: string[];
    overall_health: 'On Track' | 'At Risk' | 'Behind Schedule' | 'Completed';
    health_reason: string;
}

interface AIReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    projectId: number;
    projectName: string;
}

const HEALTH_CONFIG = {
    'On Track': { color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle2 },
    'At Risk': { color: 'bg-amber-100 text-amber-700 border-amber-200', icon: AlertTriangle },
    'Behind Schedule': { color: 'bg-red-100 text-red-700 border-red-200', icon: AlertTriangle },
    'Completed': { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: CheckCircle2 },
};

export function AIReportModal({ isOpen, onClose, projectId, projectName }: AIReportModalProps) {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ReportResult | null>(null);
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleGenerate = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await aiAPI.generateReport(projectId);
            setResult(res.data);
        } catch {
            setError('Gagal generate report.');
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = () => {
        if (!result) return;
        const content = `
PROJECT PROGRESS REPORT
${result.project_name}
Generated: ${new Date(result.generated_at).toLocaleDateString('id-ID', { dateStyle: 'full' })}
Health Status: ${result.overall_health}

EXECUTIVE SUMMARY
${result.executive_summary}

${result.sections.map(s => `${s.title.toUpperCase()}\n${s.content}`).join('\n\n')}

ACCOMPLISHMENTS
${result.accomplishments.map(a => `• ${a}`).join('\n')}

IN PROGRESS
${result.in_progress.map(a => `• ${a}`).join('\n')}

RECOMMENDATIONS
${result.recommendations.map(r => `• ${r}`).join('\n')}
        `.trim();

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report-${result.project_name.replace(/\s/g, '-').toLowerCase()}.txt`;
        a.click();
    };

    const health = result ? HEALTH_CONFIG[result.overall_health] : null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                            <TrendingUp className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900">AI Progress Report</h2>
                            <p className="text-xs text-slate-500">{projectName}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {!result && (
                        <div className="text-center py-8">
                            <TrendingUp className="w-14 h-14 text-indigo-200 mx-auto mb-4" />
                            <p className="text-slate-600 mb-2 font-medium">Generate laporan progress project</p>
                            <p className="text-slate-400 text-sm mb-6">AI akan menganalisis semua data task, waktu, dan invoice untuk membuat laporan naratif profesional siap dikirim ke klien.</p>
                            <button
                                onClick={handleGenerate}
                                disabled={loading}
                                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white rounded-xl font-medium transition-all shadow-sm"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                                {loading ? 'Generating Report...' : 'Generate Report'}
                            </button>
                        </div>
                    )}

                    {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">{error}</div>}

                    {result && (
                        <>
                            {/* Health Badge */}
                            {health && (
                                <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${health.color}`}>
                                    <health.icon className="w-5 h-5" />
                                    <div>
                                        <p className="font-semibold text-sm">{result.overall_health}</p>
                                        <p className="text-xs opacity-80">{result.health_reason}</p>
                                    </div>
                                    <span className="ml-auto text-xs opacity-60">
                                        {new Date(result.generated_at).toLocaleDateString('id-ID')}
                                    </span>
                                </div>
                            )}

                            {/* Executive Summary */}
                            <div className="bg-slate-50 rounded-xl p-5">
                                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Executive Summary</h3>
                                <p className="text-sm text-slate-700 leading-relaxed">{result.executive_summary}</p>
                            </div>

                            {/* Three columns: Done, WIP, Upcoming */}
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <h4 className="text-xs font-semibold text-green-600 uppercase tracking-wide mb-2 flex items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> Selesai
                                    </h4>
                                    <ul className="space-y-1.5">
                                        {result.accomplishments.map((a, i) => (
                                            <li key={i} className="text-xs text-slate-600 bg-green-50 rounded-lg px-2.5 py-1.5">{a}</li>
                                        ))}
                                    </ul>
                                </div>
                                <div>
                                    <h4 className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-2 flex items-center gap-1">
                                        <Clock className="w-3.5 h-3.5" /> Sedang Berjalan
                                    </h4>
                                    <ul className="space-y-1.5">
                                        {result.in_progress.map((a, i) => (
                                            <li key={i} className="text-xs text-slate-600 bg-blue-50 rounded-lg px-2.5 py-1.5">{a}</li>
                                        ))}
                                    </ul>
                                </div>
                                <div>
                                    <h4 className="text-xs font-semibold text-violet-600 uppercase tracking-wide mb-2 flex items-center gap-1">
                                        <Sparkles className="w-3.5 h-3.5" /> Selanjutnya
                                    </h4>
                                    <ul className="space-y-1.5">
                                        {result.upcoming.map((a, i) => (
                                            <li key={i} className="text-xs text-slate-600 bg-violet-50 rounded-lg px-2.5 py-1.5">{a}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            {/* Detail sections */}
                            {result.sections.map((section, i) => (
                                <div key={i}>
                                    <h3 className="font-semibold text-slate-900 mb-2">{section.title}</h3>
                                    <p className="text-sm text-slate-600 leading-relaxed">{section.content}</p>
                                </div>
                            ))}

                            {/* Risks */}
                            {result.risks.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4 text-amber-500" /> Risiko
                                    </h3>
                                    <ul className="space-y-1.5">
                                        {result.risks.map((r, i) => (
                                            <li key={i} className="text-sm text-amber-700 bg-amber-50 px-3 py-2 rounded-lg">{r}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Recommendations */}
                            {result.recommendations.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-slate-900 mb-3">Rekomendasi</h3>
                                    <ul className="space-y-1.5">
                                        {result.recommendations.map((r, i) => (
                                            <li key={i} className="text-sm text-indigo-700 bg-indigo-50 px-3 py-2 rounded-lg flex gap-2">
                                                <span className="font-bold">→</span> {r}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {result && (
                    <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
                        <button
                            onClick={handleGenerate}
                            disabled={loading}
                            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700"
                        >
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                            Regenerate
                        </button>
                        <div className="flex gap-3">
                            <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Tutup</button>
                            <button
                                onClick={handleDownload}
                                className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors"
                            >
                                <Download className="w-4 h-4" /> Download
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
