import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { projectsAPI, type ProjectInput } from '../../services/api'
import { errorMessage } from '../../services/format'
import { useIsAdmin } from '../../context/useIsAdmin'
import { Modal } from '../shared/Modal'
import type { Project } from '../../types'

const field = 'w-full px-4 py-2 border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-af-brand/30';

export function EditProjectModal({ project, onClose, onSaved }: { project: Project; onClose: () => void; onSaved: () => void }) {
    const navigate = useNavigate();
    const isAdmin = useIsAdmin();
    const [error, setError] = useState('');
    const [form, setForm] = useState({
        name: project.name,
        description: project.description ?? '',
        status: project.status,
        progress: String(project.progress),
        budget: project.budget == null ? '' : String(Number(project.budget)),
    });

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        const data: ProjectInput = {
            ...form,
            progress: Number(form.progress),
            budget: form.budget === '' ? '' : Number(form.budget),
        };
        try {
            await projectsAPI.update(project.id, data);
            onSaved();
            onClose();
        } catch (err) {
            setError(errorMessage(err, 'Failed to save project'));
        }
    };

    const remove = async () => {
        if (!window.confirm(`Delete ${project.name} and all of its tasks?`)) return;
        try {
            await projectsAPI.delete(project.id);
            navigate('/projects');
        } catch (err) {
            setError(errorMessage(err, 'Failed to delete project'));
        }
    };

    return (
        <Modal isOpen onClose={onClose} title="Edit Project">
            <form onSubmit={save} className="space-y-4 text-left">
                {error && <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg">{error}</div>}
                <label className="block text-sm font-semibold text-slate-700">Name
                    <input required className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </label>
                <label className="block text-sm font-semibold text-slate-700">Description
                    <textarea className={field} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </label>
                <div className="grid grid-cols-3 gap-4">
                    <label className="block text-sm font-semibold text-slate-700">Status
                        <select className={field} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Project['status'] })}>
                            {['In Progress', 'Completed', 'On Hold', 'Cancelled'].map(s => <option key={s}>{s}</option>)}
                        </select>
                    </label>
                    <label className="block text-sm font-semibold text-slate-700">Progress (%)
                        <input required type="number" min="0" max="100" className={field} value={form.progress} onChange={(e) => setForm({ ...form, progress: e.target.value })} />
                    </label>
                    <label className="block text-sm font-semibold text-slate-700">Budget (Rp)
                        <input type="number" min="0" className={field} value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
                    </label>
                </div>
                <div className="pt-2 flex justify-between gap-3">
                    {isAdmin ? <button type="button" onClick={remove} className="px-4 py-2 text-red-600 font-semibold">Delete</button> : <span />}
                    <button type="submit" className="px-4 py-2 bg-af-brand text-af-ink font-semibold rounded-lg">Save Changes</button>
                </div>
            </form>
        </Modal>
    );
}
