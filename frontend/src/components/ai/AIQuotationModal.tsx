import { useState } from 'react';
import { X, Sparkles, Loader2, Copy, Check, FileText } from 'lucide-react';
import { aiAPI } from '../../services/api';

interface QuotationResult {
    scope_of_work: string;
    deliverables: string[];
    line_items: { item: string; description: string; quantity: number; unit: string; unit_price: number; total: number }[];
    subtotal: number;
    tax_percent: number;
    tax_amount: number;
    grand_total: number;
    payment_terms: string;
    validity_days: number;
    terms_and_conditions: string[];
    notes: string;
}

interface AIQuotationModalProps {
    isOpen: boolean;
    onClose: () => void;
    prefillClientName?: string;
    prefillTitle?: string;
}

function fmt(n: number) {
    return `Rp ${Number(n).toLocaleString('id-ID')}`;
}

export function AIQuotationModal({ isOpen, onClose, prefillClientName = '', prefillTitle = '' }: AIQuotationModalProps) {
    const [form, setForm] = useState({
        client_name: prefillClientName,
        project_title: prefillTitle,
        description: '',
        budget: '',
    });
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<QuotationResult | null>(null);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    if (!isOpen) return null;

    const handleGenerate = async () => {
        if (!form.client_name || !form.project_title) return;
        setLoading(true);
        setError('');
        setResult(null);
        try {
            const res = await aiAPI.generateQuotation({
                client_name: form.client_name,
                project_title: form.project_title,
                description: form.description,
                budget: form.budget ? Number(form.budget) : undefined,
            });
            setResult(res.data);
        } catch {
            setError('Gagal generate quotation.');
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = () => {
        if (!result) return;
        const text = `
QUOTATION - ${form.project_title}
Client: ${form.client_name}

SCOPE OF WORK:
${result.scope_of_work}

DELIVERABLES:
${result.deliverables.map(d => `• ${d}`).join('\n')}

LINE ITEMS:
${result.line_items.map(i => `${i.item} — ${fmt(i.total)}`).join('\n')}

Subtotal: ${fmt(result.subtotal)}
Tax (${result.tax_percent}%): ${fmt(result.tax_amount)}
TOTAL: ${fmt(result.grand_total)}

Payment Terms: ${result.payment_terms}
Valid for: ${result.validity_days} hari
        `.trim();
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-emerald-50 to-teal-50">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center">
                            <FileText className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900">AI Quotation Generator</h2>
                            <p className="text-xs text-slate-500">Buat dokumen quotation profesional dalam hitungan detik</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Form */}
                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { label: 'Nama Client *', key: 'client_name', placeholder: 'PT. Contoh Digital' },
                            { label: 'Judul Project *', key: 'project_title', placeholder: 'Website E-Commerce' },
                        ].map(({ label, key, placeholder }) => (
                            <div key={key}>
                                <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
                                <input
                                    value={form[key as keyof typeof form]}
                                    onChange={(e) => setForm(prev => ({ ...prev, [key]: e.target.value }))}
                                    placeholder={placeholder}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                                />
                            </div>
                        ))}
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Budget (Rp, opsional)</label>
                            <input
                                type="number"
                                value={form.budget}
                                onChange={(e) => setForm(prev => ({ ...prev, budget: e.target.value }))}
                                placeholder="15000000"
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Deskripsi singkat (opsional)</label>
                            <input
                                value={form.description}
                                onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                                placeholder="Tambahkan detail scope..."
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                            />
                        </div>
                    </div>

                    <button
                        onClick={handleGenerate}
                        disabled={!form.client_name || !form.project_title || loading}
                        className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-all shadow-sm"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        {loading ? 'Generating...' : 'Generate Quotation'}
                    </button>

                    {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">{error}</div>}

                    {result && (
                        <div className="border border-slate-200 rounded-2xl overflow-hidden">
                            {/* Quotation Header */}
                            <div className="bg-gradient-to-r from-slate-800 to-slate-700 text-white px-6 py-4">
                                <h3 className="font-bold text-lg">{form.project_title}</h3>
                                <p className="text-slate-300 text-sm">Client: {form.client_name}</p>
                            </div>

                            <div className="p-6 space-y-5">
                                {/* Scope */}
                                <div>
                                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Scope of Work</h4>
                                    <p className="text-sm text-slate-700 leading-relaxed">{result.scope_of_work}</p>
                                </div>

                                {/* Deliverables */}
                                <div>
                                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Deliverables</h4>
                                    <ul className="space-y-1">
                                        {result.deliverables.map((d, i) => (
                                            <li key={i} className="text-sm text-slate-700 flex gap-2">
                                                <span className="text-emerald-500">✓</span> {d}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Line Items */}
                                <div>
                                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Rincian Biaya</h4>
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-100 text-xs text-slate-500">
                                                <th className="text-left pb-2 font-medium">Item</th>
                                                <th className="text-right pb-2 font-medium">Qty</th>
                                                <th className="text-right pb-2 font-medium">Harga</th>
                                                <th className="text-right pb-2 font-medium">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {result.line_items.map((item, i) => (
                                                <tr key={i} className="border-b border-slate-50">
                                                    <td className="py-2 text-slate-700">{item.item}</td>
                                                    <td className="py-2 text-right text-slate-500">{item.quantity} {item.unit}</td>
                                                    <td className="py-2 text-right text-slate-500">{fmt(item.unit_price)}</td>
                                                    <td className="py-2 text-right font-medium text-slate-800">{fmt(item.total)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot>
                                            <tr className="text-slate-600">
                                                <td colSpan={3} className="pt-3 text-right text-sm">Subtotal</td>
                                                <td className="pt-3 text-right font-medium">{fmt(result.subtotal)}</td>
                                            </tr>
                                            <tr className="text-slate-600">
                                                <td colSpan={3} className="text-right text-sm">PPN ({result.tax_percent}%)</td>
                                                <td className="text-right">{fmt(result.tax_amount)}</td>
                                            </tr>
                                            <tr className="text-slate-900 font-bold border-t border-slate-200">
                                                <td colSpan={3} className="pt-2 text-right">TOTAL</td>
                                                <td className="pt-2 text-right text-emerald-700">{fmt(result.grand_total)}</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>

                                <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 rounded-xl p-4">
                                    <div>
                                        <span className="text-xs text-slate-500 font-medium">Payment Terms</span>
                                        <p className="text-slate-700 mt-0.5">{result.payment_terms}</p>
                                    </div>
                                    <div>
                                        <span className="text-xs text-slate-500 font-medium">Valid Selama</span>
                                        <p className="text-slate-700 mt-0.5">{result.validity_days} hari</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {result && (
                    <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
                        <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Tutup</button>
                        <button
                            onClick={handleCopy}
                            className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-medium transition-colors"
                        >
                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            {copied ? 'Copied!' : 'Copy Teks'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
