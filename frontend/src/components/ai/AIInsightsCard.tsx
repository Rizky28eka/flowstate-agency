import { useState } from 'react';
import { Sparkles, Loader2, AlertTriangle, TrendingUp, CheckCircle2, RefreshCw, Mail } from 'lucide-react';
import { aiAPI } from '../../services/api';
import { AIEmailModal } from './AIEmailModal';

interface InvoiceInsights {
    stats: {
        total_invoices: number;
        total_value: number;
        paid_value: number;
        pending_value: number;
        overdue_value: number;
        collection_rate_percent: number;
    };
    anomalies: {
        invoice_id: number;
        invoice_number: string;
        type: string;
        severity: 'low' | 'medium' | 'high';
        description: string;
    }[];
    overdue_risk: { client_name: string; total_at_risk: number; reason: string }[];
    recommendations: string[];
    overall_health: 'Healthy' | 'Warning' | 'Critical';
}

function fmt(n: number) {
    if (n >= 1e9) return `Rp ${(n / 1e9).toFixed(1)}M`;
    if (n >= 1e6) return `Rp ${(n / 1e6).toFixed(1)}jt`;
    return `Rp ${n.toLocaleString('id-ID')}`;
}

const SEVERITY_COLOR = {
    low: 'border-l-slate-300 bg-slate-50',
    medium: 'border-l-amber-400 bg-amber-50',
    high: 'border-l-red-500 bg-red-50',
};

const HEALTH_CONFIG = {
    Healthy: { color: 'text-green-700 bg-green-100', icon: CheckCircle2 },
    Warning: { color: 'text-amber-700 bg-amber-100', icon: AlertTriangle },
    Critical: { color: 'text-red-700 bg-red-100', icon: AlertTriangle },
};

export function AIInsightsCard() {
    const [loading, setLoading] = useState(false);
    const [insights, setInsights] = useState<InvoiceInsights | null>(null);
    const [error, setError] = useState('');
    const [emailModal, setEmailModal] = useState<{ open: boolean; clientName: string; atRisk: number } | null>(null);

    const fetchInsights = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await aiAPI.invoiceInsights();
            setInsights(res.data);
        } catch {
            setError('Analisis AI belum bisa dijalankan. Periksa apakah AI sudah diaktifkan di server.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return (
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Analyzing invoices with AI...</span>
        </div>
    );

    if (error) return (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-500">
            {error}
            <button onClick={fetchInsights} className="ml-2 text-af-ink font-medium hover:opacity-70">Retry</button>
        </div>
    );

    // Runs only on request: every analysis sends invoice data to the AI provider and costs money.
    if (!insights) return (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
            <button onClick={fetchInsights} className="flex items-center gap-2 text-sm font-semibold text-af-ink hover:opacity-70">
                <Sparkles className="w-4 h-4" /> Analisis tagihan dengan AI
            </button>
        </div>
    );

    const healthConfig = HEALTH_CONFIG[insights.overall_health];

    return (
        <>
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-af-brand" />
                        <h3 className="font-semibold text-slate-900 text-sm">AI Invoice Insights</h3>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1 ${healthConfig.color}`}>
                            <healthConfig.icon className="w-3 h-3" />
                            {insights.overall_health}
                        </span>
                    </div>
                    <button onClick={fetchInsights} className="text-slate-400 hover:text-slate-600">
                        <RefreshCw className="w-4 h-4" />
                    </button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-4 divide-x divide-slate-100 border-b border-slate-100">
                    {[
                        { label: 'Total', value: fmt(insights.stats.total_value), color: 'text-slate-900' },
                        { label: 'Paid', value: fmt(insights.stats.paid_value), color: 'text-green-600' },
                        { label: 'Pending', value: fmt(insights.stats.pending_value), color: 'text-amber-600' },
                        { label: 'Overdue', value: fmt(insights.stats.overdue_value), color: 'text-red-600' },
                    ].map(({ label, value, color }) => (
                        <div key={label} className="px-4 py-3 text-center">
                            <p className="text-xs text-slate-400 font-medium">{label}</p>
                            <p className={`font-bold text-sm mt-0.5 ${color}`}>{value}</p>
                        </div>
                    ))}
                </div>

                <div className="p-5 space-y-5">
                    {/* Collection Rate */}
                    <div>
                        <div className="flex justify-between text-xs text-slate-500 mb-1">
                            <span>Collection Rate</span>
                            <span className="font-semibold text-slate-700">{insights.stats.collection_rate_percent.toFixed(0)}%</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all ${
                                    insights.stats.collection_rate_percent >= 70 ? 'bg-green-500' :
                                    insights.stats.collection_rate_percent >= 40 ? 'bg-amber-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(insights.stats.collection_rate_percent, 100)}%` }}
                            />
                        </div>
                    </div>

                    {/* Anomalies */}
                    {insights.anomalies.length > 0 && (
                        <div>
                            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Anomali Terdeteksi</h4>
                            <div className="space-y-2">
                                {insights.anomalies.slice(0, 3).map((a, i) => (
                                    <div key={i} className={`border-l-4 pl-3 py-1.5 rounded-r-lg text-xs ${SEVERITY_COLOR[a.severity]}`}>
                                        <p className="font-medium text-slate-700">{a.invoice_number} — {a.type.replace(/_/g, ' ')}</p>
                                        <p className="text-slate-500 mt-0.5">{a.description}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* At Risk */}
                    {insights.overdue_risk.length > 0 && (
                        <div>
                            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1">
                                <TrendingUp className="w-3.5 h-3.5" /> Risiko Pembayaran
                            </h4>
                            <div className="space-y-2">
                                {insights.overdue_risk.map((r, i) => (
                                    <div key={i} className="flex items-center justify-between bg-red-50 rounded-lg px-3 py-2">
                                        <div>
                                            <p className="text-xs font-medium text-slate-800">{r.client_name}</p>
                                            <p className="text-xs text-slate-500">{r.reason}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-bold text-red-600">{fmt(r.total_at_risk)}</span>
                                            <button
                                                onClick={() => setEmailModal({ open: true, clientName: r.client_name, atRisk: r.total_at_risk })}
                                                className="p-1 bg-white hover:bg-red-100 border border-red-200 rounded-lg text-red-600 transition-colors"
                                                title="Draft reminder email"
                                            >
                                                <Mail className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Recommendations */}
                    {insights.recommendations.length > 0 && (
                        <div>
                            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Rekomendasi AI</h4>
                            <ul className="space-y-1.5">
                                {insights.recommendations.slice(0, 3).map((r, i) => (
                                    <li key={i} className="text-xs text-af-ink bg-af-brand/10 rounded-lg px-3 py-2 flex gap-1.5">
                                        <span className="font-bold">→</span> {r}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>

            {emailModal?.open && (
                <AIEmailModal
                    isOpen
                    onClose={() => setEmailModal(null)}
                    emailType="payment_reminder"
                    data={{
                        client_name: emailModal.clientName,
                        amount: emailModal.atRisk,
                        status: 'Overdue',
                    }}
                />
            )}
        </>
    );
}
