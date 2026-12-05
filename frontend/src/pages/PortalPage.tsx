import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { card, primaryButton } from '../components/shared/styles'
import { useAuth } from '../context/AuthContext'
import { portalAPI } from '../services/api'
import { errorMessage, rupiah } from '../services/format'
import { printInvoice } from '../services/printInvoice'

interface Portal {
    projects: { id: number; name: string; description: string | null; status: string; progress: number }[];
    quotations: { id: number; title: string; description: string | null; amount: string; status: string }[];
    invoices: { id: number; invoice_number: string; amount: number; status: string; due_date: string; project_name: string; client_name: string }[];
}

const Empty = ({ children }: { children: string }) => <p className="text-sm text-slate-500">{children}</p>;

export default function PortalPage() {
    const { user, logout } = useAuth();
    const [data, setData] = useState<Portal | null>(null);
    const [message, setMessage] = useState('');
    const isClient = user?.role === 'client';

    const load = useCallback(() => portalAPI.get()
        .then(response => setData(response.data))
        .catch(error => setMessage(errorMessage(error, 'Failed to load your portal'))), []);

    useEffect(() => { if (isClient) void load(); }, [isClient, load]);

    if (!user) return <Navigate to="/login" replace />;
    if (!isClient) return <Navigate to="/dashboard" replace />;

    const decide = async (id: number, status: 'Accepted' | 'Rejected') => {
        if (!window.confirm(`Mark this quotation as ${status}?`)) return;
        try {
            await portalAPI.decide(id, status);
            setMessage(`Quotation ${status.toLowerCase()}.`);
        } catch (error) {
            setMessage(errorMessage(error, 'Failed to record your decision'));
        }
        await load();
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <header className="bg-white border-b border-slate-200">
                <div className="max-w-5xl mx-auto h-16 px-4 sm:px-8 flex items-center justify-between">
                    <span className="text-xl font-bold">AgencyFlow</span>
                    <button onClick={logout} className="text-sm font-semibold text-slate-600">Sign out</button>
                </div>
            </header>
            <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-8 text-left">
                <h1 className="text-2xl font-bold">Welcome, {user.name}</h1>
                {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
                {data && (
                    <>
                        <section className="space-y-4">
                            <h2 className="text-lg font-bold">Projects</h2>
                            {data.projects.length === 0 && <Empty>No projects yet.</Empty>}
                            <div className="grid md:grid-cols-2 gap-4">
                                {data.projects.map(project => (
                                    <article key={project.id} className={card}>
                                        <h3 className="font-bold">{project.name}</h3>
                                        <p className="text-sm text-slate-500">{project.status} · {project.progress}%</p>
                                        <div className="bg-slate-100 rounded-full h-2">
                                            <div className="bg-af-brand h-2 rounded-full" style={{ width: `${project.progress}%` }} />
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </section>
                        <section className="space-y-4">
                            <h2 className="text-lg font-bold">Quotations</h2>
                            {data.quotations.length === 0 && <Empty>No quotations yet.</Empty>}
                            <div className="grid md:grid-cols-2 gap-4">
                                {data.quotations.map(quotation => (
                                    <article key={quotation.id} className={card}>
                                        <h3 className="font-bold">{quotation.title}</h3>
                                        <p className="text-sm text-slate-500">{quotation.status} · {rupiah(quotation.amount)}</p>
                                        {quotation.description && <p className="text-sm text-slate-600">{quotation.description}</p>}
                                        {quotation.status === 'Sent' && (
                                            <div className="flex gap-3">
                                                <button onClick={() => decide(quotation.id, 'Accepted')} className={primaryButton}>Approve</button>
                                                <button onClick={() => decide(quotation.id, 'Rejected')} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Reject</button>
                                            </div>
                                        )}
                                    </article>
                                ))}
                            </div>
                        </section>
                        <section className="space-y-4">
                            <h2 className="text-lg font-bold">Invoices</h2>
                            {data.invoices.length === 0 && <Empty>No invoices yet.</Empty>}
                            <div className="grid md:grid-cols-2 gap-4">
                                {data.invoices.map(invoice => (
                                    <article key={invoice.id} className={card}>
                                        <h3 className="font-bold">{invoice.invoice_number}</h3>
                                        <p className="text-sm text-slate-500">{invoice.status} · {rupiah(invoice.amount)} · due {new Date(invoice.due_date).toLocaleDateString('id-ID')}</p>
                                        <button onClick={() => printInvoice(invoice)} className="text-sm font-semibold">Print or save PDF</button>
                                    </article>
                                ))}
                            </div>
                        </section>
                    </>
                )}
            </main>
        </div>
    );
}
