import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, MoreVertical, Plus, Loader2, Sparkles, TrendingUp, ListOrdered } from 'lucide-react'
import { projectsAPI, usersAPI } from '../services/api'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import KanbanBoard from '../components/project/KanbanBoard'
import { Modal } from '../components/shared/Modal'
import { AIScopeModal } from '../components/ai/AIScopeModal'
import { AIReportModal } from '../components/ai/AIReportModal'
import { AIPrioritizeModal } from '../components/ai/AIPrioritizeModal'
import { EditProjectModal } from '../components/project/EditProjectModal'
import { errorMessage, rupiah } from '../services/format'
import { tasksAPI } from '../services/api'
import type { Project, Task, User } from '../types'

function ProjectDetail() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [project, setProject] = useState<Project | null>(null);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [staff, setStaff] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        priority: 'Medium' as Task['priority'],
        assigned_to: '',
        due_date: ''
    });
    const [error, setError] = useState('');

    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [editingProject, setEditingProject] = useState(false);
    const [taskStatus, setTaskStatus] = useState<Task['status']>('To Do');

    const openTask = (task: Task | null, status: Task['status'] = 'To Do') => {
        setEditingTask(task);
        setTaskStatus(task?.status ?? status);
        setFormData({
            title: task?.title ?? '',
            description: task?.description ?? '',
            priority: task?.priority ?? 'Medium',
            assigned_to: task?.assigned_to ? String(task.assigned_to) : '',
            due_date: task?.due_date?.slice(0, 10) ?? '',
        });
        setError('');
        setIsModalOpen(true);
    };

    const deleteTask = async () => {
        if (!editingTask || !window.confirm(`Delete ${editingTask.title}?`)) return;
        try {
            await tasksAPI.delete(editingTask.id);
            setIsModalOpen(false);
            fetchData();
        } catch (err) {
            setError(errorMessage(err, 'Failed to delete task'));
        }
    };

    const addScopedTasks = async (scoped: { title: string; description: string; estimated_hours: number; priority: string }[]) => {
        try {
            for (const task of scoped) {
                await projectsAPI.createTask(Number(id), { ...task, priority: task.priority as Task['priority'] });
            }
        } catch (err) {
            window.alert(errorMessage(err, 'Some tasks could not be added'));
        }
        fetchData();
    };

    // AI Modal states
    const [aiScopeOpen, setAiScopeOpen] = useState(false);
    const [aiReportOpen, setAiReportOpen] = useState(false);
    const [aiPrioritizeOpen, setAiPrioritizeOpen] = useState(false);

    const fetchData = useCallback(async () => {
        if (!id) return;
        try {
            const [projectRes, tasksRes, staffRes] = await Promise.all([
                projectsAPI.getById(parseInt(id)),
                projectsAPI.getTasks(parseInt(id)),
                usersAPI.getStaff()
            ]);
            setProject(projectRes.data);
            setTasks(tasksRes.data);
            setStaff(staffRes.data);
        } catch (error) {
            console.error('Failed to fetch project details:', error);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!id) return;
        setError('');
        setIsSubmitting(true);
        try {
            const data = {
                ...formData,
                status: taskStatus,
                assigned_to: formData.assigned_to ? parseInt(formData.assigned_to) : '' as const,
            };
            await (editingTask ? tasksAPI.update(editingTask.id, data) : projectsAPI.createTask(parseInt(id), data));
            setIsModalOpen(false);
            fetchData();
        } catch (err) {
            setError((err as { response?: { data?: { error?: string } } }).response?.data?.error || 'Failed to save task');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="w-12 h-12 border-4 border-slate-200 border-t-af-brand rounded-full animate-spin"></div>
                </div>
            </DashboardLayout>
        );
    }

    if (!project) {
        return (
            <DashboardLayout>
                <div className="text-center py-20">
                    <h2 className="text-2xl font-bold text-slate-900">Project Not Found</h2>
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="mt-4 text-af-ink font-medium hover:opacity-70"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            {/* Project Header */}
            <div className="mb-8">
                <button
                    onClick={() => navigate('/projects')}
                    className="flex items-center gap-2 text-slate-500 hover:text-af-brand mb-4 transition-colors text-sm font-medium"
                >
                    <ArrowLeft size={16} />
                    Back to Projects
                </button>
                <div className="flex justify-between items-start">
                    <div className="text-left">
                        <div className="flex items-center gap-3 mb-2">
                            <h1 className="text-3xl font-bold text-slate-900">{project.name}</h1>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${project.status === 'Completed' ? 'bg-green-100 text-green-700' :
                                    project.status === 'In Progress' ? 'bg-blue-100 text-blue-700' :
                                        'bg-slate-100 text-slate-700'
                                }`}>
                                {project.status}
                            </span>
                        </div>
                        <p className="text-slate-500 max-w-2xl">{project.description || 'No description provided.'}</p>
                    </div>
                    <div className="flex gap-3 flex-wrap">
                        <button
                            onClick={() => setAiPrioritizeOpen(true)}
                            className="flex items-center gap-2 px-3 py-2 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 rounded-lg text-sm font-medium transition-colors"
                        >
                            <ListOrdered size={16} />
                            AI Prioritize
                        </button>
                        <button
                            onClick={() => setAiReportOpen(true)}
                            className="flex items-center gap-2 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-sm font-medium transition-colors"
                        >
                            <TrendingUp size={16} />
                            AI Report
                        </button>
                        <button
                            onClick={() => setAiScopeOpen(true)}
                            className="flex items-center gap-2 px-3 py-2 bg-af-brand/10 hover:bg-af-brand/15 text-af-ink border border-af-brand/20 rounded-lg text-sm font-medium transition-colors"
                        >
                            <Sparkles size={16} />
                            AI Scope
                        </button>
                        <button
                            onClick={() => setEditingProject(true)}
                            aria-label="Edit project"
                            className="p-2 text-slate-400 hover:text-slate-600 bg-white border border-slate-200 rounded-lg"
                        >
                            <MoreVertical size={20} />
                        </button>
                        <button
                            onClick={() => openTask(null)}
                            className="flex items-center gap-2 px-4 py-2 bg-af-brand hover:bg-af-branddim text-af-ink rounded-lg font-medium shadow-sm transition-colors"
                        >
                            <Plus size={18} />
                            Add Task
                        </button>
                    </div>
                </div>
            </div>

            {/* Project Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 text-left">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500 font-medium mb-1">Client</p>
                    <p className="text-lg font-semibold text-slate-900">{project.client || 'Internal'}</p>
                </div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500 font-medium mb-1">Overall Progress</p>
                    <div className="flex items-center gap-4 mt-2">
                        <div className="flex-1 bg-slate-100 rounded-full h-2">
                            <div className="bg-af-brand h-2 rounded-full" style={{ width: `${project.progress}%` }}></div>
                        </div>
                        <span className="text-sm font-bold text-slate-900">{project.progress}%</span>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500 font-medium mb-1">Budget</p>
                    <p className="text-lg font-semibold text-slate-900">{rupiah(project.budget)}</p>
                </div>
            </div>

            {/* Kanban Board Section */}
            <div className="flex flex-col h-[600px]">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-slate-900">Task Board</h2>
                    <div className="flex gap-2">
                        <span className="text-sm text-slate-500 font-medium">{tasks.length} Total Tasks</span>
                    </div>
                </div>

                <div className="flex-1 overflow-hidden">
                    {tasks.length > 0 ? (
                        <KanbanBoard tasks={tasks} onTaskUpdate={fetchData} onAdd={(status) => openTask(null, status)} onEdit={(task) => openTask(task)} />
                    ) : (
                        <div className="h-full bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-center p-12">
                            <CheckCircle2 className="w-12 h-12 text-slate-300 mb-3" />
                            <p className="text-slate-500 font-medium">No tasks assigned to this project yet.</p>
                            <button
                                onClick={() => openTask(null)}
                                className="mt-2 text-af-ink text-sm font-semibold hover:opacity-70"
                            >
                                Create your first task
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Add Task Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingTask ? 'Edit Task' : 'Create New Task'}
            >
                <form onSubmit={handleCreateTask} className="space-y-4 text-left">
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg">
                            {error}
                        </div>
                    )}
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-700">Task Title</label>
                        <input
                            required
                            type="text"
                            className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-af-brand/30 focus:border-af-brand outline-none transition-all"
                            placeholder="e.g. Design homepage layout"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-700">Description</label>
                        <textarea
                            className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-af-brand/30 focus:border-af-brand outline-none transition-all min-h-[80px]"
                            placeholder="Briefly describe the task..."
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-sm font-semibold text-slate-700">Priority</label>
                            <select
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-af-brand/30 focus:border-af-brand outline-none transition-all bg-white"
                                value={formData.priority}
                                onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'Low' | 'Medium' | 'High' | 'Urgent' })}
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Urgent">Urgent</option>
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-semibold text-slate-700">Assign To</label>
                            <select
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-af-brand/30 focus:border-af-brand outline-none transition-all bg-white"
                                value={formData.assigned_to}
                                onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                            >
                                <option value="">Unassigned</option>
                                {staff.map(member => (
                                    <option key={member.id} value={member.id}>{member.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-700">Due Date</label>
                        <input
                            type="date"
                            className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-af-brand/30 focus:border-af-brand outline-none transition-all"
                            value={formData.due_date}
                            onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                        />
                    </div>
                    {editingTask && (
                        <button type="button" onClick={deleteTask} className="text-sm font-semibold text-red-600">Delete task</button>
                    )}
                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={() => setIsModalOpen(false)}
                            className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 font-semibold rounded-lg hover:bg-slate-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 px-4 py-2 bg-af-brand text-af-ink font-semibold rounded-lg hover:bg-af-branddim transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? <Loader2 className="animate-spin w-4 h-4" /> : editingTask ? 'Save Changes' : 'Create Task'}
                        </button>
                    </div>
                </form>
            </Modal>

            {editingProject && (
                <EditProjectModal project={project} onClose={() => setEditingProject(false)} onSaved={fetchData} />
            )}

            {/* AI Modals */}
            <AIScopeModal
                isOpen={aiScopeOpen}
                onClose={() => setAiScopeOpen(false)}
                onApply={addScopedTasks}
            />
            {aiReportOpen && id && (
                <AIReportModal
                    isOpen={aiReportOpen}
                    onClose={() => setAiReportOpen(false)}
                    projectId={parseInt(id)}
                    projectName={project?.name || ''}
                />
            )}
            <AIPrioritizeModal
                isOpen={aiPrioritizeOpen}
                onClose={() => setAiPrioritizeOpen(false)}
                projectId={id ? parseInt(id) : undefined}
            />
        </DashboardLayout>
    );
}

export default ProjectDetail
