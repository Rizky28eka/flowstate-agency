import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { card, field, label, primaryButton } from '../components/shared/styles'
import { useAuth } from '../context/AuthContext'
import { useIsAdmin } from '../context/useIsAdmin'
import { usersAPI } from '../services/api'
import { errorMessage } from '../services/format'
import type { User } from '../types'

type Member = User & { is_active: boolean };

const emptyForm = { name: '', email: '', password: '', role: 'member' };

export default function TeamPage() {
    const { user } = useAuth();
    const isAdmin = useIsAdmin();
    const [members, setMembers] = useState<Member[]>([]);
    const [form, setForm] = useState(emptyForm);
    const [message, setMessage] = useState('');
    const roles = ['member', 'admin', 'client', ...(user?.role === 'superadmin' ? ['superadmin'] : [])];

    const load = useCallback(() => usersAPI.getAll()
        .then(response => setMembers(response.data))
        .catch(error => setMessage(errorMessage(error, 'Failed to load users'))), []);

    useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

    if (!isAdmin) return <Navigate to="/dashboard" replace />;

    const run = async (action: () => Promise<unknown>, success: string) => {
        try {
            await action();
            setMessage(success);
            await load();
            return true;
        } catch (error) {
            setMessage(errorMessage(error, 'Request failed'));
            return false;
        }
    };

    const invite = async (e: React.FormEvent) => {
        e.preventDefault();
        if (await run(() => usersAPI.create(form), 'Account created.')) setForm(emptyForm);
    };

    const resetPassword = (member: Member) => {
        const password = window.prompt(`New password for ${member.name} (at least 8 characters)`);
        if (password) void run(() => usersAPI.resetPassword(member.id, password), 'Password reset.');
    };

    return (
        <DashboardLayout>
            <h1 className="text-2xl font-bold text-slate-900 mb-8 text-left">Team</h1>
            {message && <p role="status" className="mb-4 text-sm text-slate-700 text-left">{message}</p>}

            <form onSubmit={invite} className={`${card} mb-6`}>
                <h2 className="font-bold">Add account</h2>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <label className={label}>Name
                        <input required className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </label>
                    <label className={label}>Email
                        <input required type="email" className={field} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    </label>
                    <label className={label}>Temporary password
                        <input required minLength={8} type="password" autoComplete="new-password" className={field} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                    </label>
                    <label className={label}>Role
                        <select className={field} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                            {roles.map(role => <option key={role}>{role}</option>)}
                        </select>
                    </label>
                </div>
                <button type="submit" className={primaryButton}>Add Account</button>
            </form>

            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>{['Name', 'Role', 'Status', ''].map(heading => <th key={heading} className="px-6 py-4">{heading}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {members.map(member => {
                            const locked = member.id === user?.id || (member.role === 'superadmin' && user?.role !== 'superadmin');
                            return (
                                <tr key={member.id}>
                                    <td className="px-6 py-4"><p className="font-semibold">{member.name}</p><p className="text-slate-500">{member.email}</p></td>
                                    <td className="px-6 py-4">
                                        {locked ? member.role : (
                                            <select aria-label={`Role of ${member.name}`} className="border border-slate-200 rounded-lg px-2 py-1 bg-white" value={member.role}
                                                onChange={(e) => run(() => usersAPI.update(member.id, { role: e.target.value, is_active: member.is_active }), 'Role updated.')}>
                                                {roles.map(role => <option key={role}>{role}</option>)}
                                            </select>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">{member.is_active ? 'Active' : 'Deactivated'}</td>
                                    <td className="px-6 py-4 text-right whitespace-nowrap">
                                        {!locked && (
                                            <>
                                                <button onClick={() => resetPassword(member)} className="font-semibold text-slate-600 mr-4">Reset password</button>
                                                <button onClick={() => run(() => usersAPI.update(member.id, { role: member.role, is_active: !member.is_active }), 'Status updated.')} className="font-semibold text-red-600">
                                                    {member.is_active ? 'Deactivate' : 'Activate'}
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </DashboardLayout>
    );
}
