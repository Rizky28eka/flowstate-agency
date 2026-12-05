
import axios from 'axios';

const API_URL = '/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add token to requests automatically
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('agencyflow_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle 401 errors (token expired)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('agencyflow_token');
            localStorage.removeItem('agencyflow_user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export interface ProjectInput {
    name: string;
    description?: string;
    client_id?: number | '';
    status?: 'In Progress' | 'Completed' | 'On Hold' | 'Cancelled';
    progress?: number;
    budget?: number | '';
}

export interface TaskInput {
    title: string;
    description?: string;
    priority?: 'Low' | 'Medium' | 'High' | 'Urgent';
    status?: 'Backlog' | 'To Do' | 'In Progress' | 'Review' | 'Done';
    assigned_to?: number | '';
    due_date?: string;
    estimated_hours?: number | '';
}

export const authAPI = {
    register: (data: { email: string; password: string; name: string }) =>
        api.post('/auth/register', data),

    login: (data: { email: string; password: string }) =>
        api.post('/auth/login', data),

    updateProfile: (name: string) => api.put('/auth/me', { name }),

    changePassword: (data: { current_password: string; new_password: string }) => api.put('/auth/password', data),

    getCurrentUser: () =>
        api.get('/auth/me'),

    getConfig: () => api.get('/auth/config'),

    forgotPassword: (email: string) => api.post('/auth/forgot', { email }),

    resetPassword: (data: { token: string; password: string }) => api.post('/auth/reset', data),
};

export const projectsAPI = {
    getAll: () => api.get('/projects'),
    getById: (id: number) => api.get(`/projects/${id}`),
    create: (data: ProjectInput) => api.post('/projects', data),
    update: (id: number, data: Partial<ProjectInput>) => api.put(`/projects/${id}`, data),
    delete: (id: number) => api.delete(`/projects/${id}`),
    getTasks: (id: number) => api.get(`/projects/${id}/tasks`),
    createTask: (id: number, data: TaskInput) => api.post(`/projects/${id}/tasks`, data),
    startTimer: (id: number) => api.post(`/tasks/${id}/timer/start`),
    stopTimer: (id: number) => api.post(`/tasks/${id}/timer/stop`),
    getTimerStatus: (id: number) => api.get(`/tasks/${id}/timer/status`),
};

export const tasksAPI = {
    update: (id: number, data: Partial<TaskInput>) => api.put(`/tasks/${id}`, data),
    delete: (id: number) => api.delete(`/tasks/${id}`),
};

export const clientsAPI = {
    getAll: () => api.get('/clients'),
    getById: (id: number) => api.get(`/clients/${id}`),
    create: (data: { name: string; email: string }) => api.post('/clients', data),
    update: (id: number, data: { name: string; email: string }) => api.put(`/clients/${id}`, data),
    delete: (id: number) => api.delete(`/clients/${id}`),
};

export const portalAPI = {
    get: () => api.get('/portal'),
    decide: (id: number, status: 'Accepted' | 'Rejected') => api.put(`/portal/quotations/${id}`, { status }),
};

export const usersAPI = {
    getStaff: () => api.get('/users/staff'),
    getAll: () => api.get('/users'),
    create: (data: { name: string; email: string; password: string; role: string }) => api.post('/users', data),
    update: (id: number, data: { role: string; is_active: boolean }) => api.put(`/users/${id}`, data),
    resetPassword: (id: number, password: string) => api.put(`/users/${id}/password`, { password }),
};

export const invoicesAPI = {
    getAll: () => api.get('/invoices'),
    getById: (id: number) => api.get(`/invoices/${id}`),
    create: (data: { project_id: number; client_id: number; invoice_number: string; amount: number; due_date: string }) => api.post('/invoices', data),
    updateStatus: (id: number, status: string) => api.put(`/invoices/${id}/status`, { status }),
};

export const quotationsAPI = {
    getAll: () => api.get('/quotations'),
    create: (data: { client_id: number; title: string; description: string; amount: number }) => api.post('/quotations', data),
    update: (id: number, data: { client_id: number; title: string; description: string; amount: number }) => api.put(`/quotations/${id}`, data),
    delete: (id: number) => api.delete(`/quotations/${id}`),
    updateStatus: (id: number, status: string) => api.put(`/quotations/${id}/status`, { status }),
    convertToProject: (id: number) => api.post(`/quotations/${id}/convert`),
};

// ─── AI API ───────────────────────────────────────────────────────────────────

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export const aiAPI = {
    // 1. Project scoping — returns breakdown tasks, budget, timeline
    scopeProject: (description: string) =>
        api.post('/ai/scope-project', { description }),

    // 2. Quotation generator
    generateQuotation: (data: {
        client_name: string;
        project_title: string;
        description?: string;
        tasks?: { title: string; estimated_hours: number }[];
        budget?: number;
    }) => api.post('/ai/generate-quotation', data),

    // 3. Task prioritization
    prioritizeTasks: (project_id?: number) =>
        api.post('/ai/prioritize-tasks', project_id ? { project_id } : {}),

    // 4. Chat — uses native fetch for SSE streaming
    chatStream: (messages: ChatMessage[], onChunk: (text: string) => void, onDone: () => void, onError: (e: string) => void) => {
        const token = localStorage.getItem('agencyflow_token');
        const ctrl = new AbortController();

        fetch('/api/ai/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ messages }),
            signal: ctrl.signal,
        }).then(async (res) => {
            if (!res.ok || !res.body) { onError('Request failed'); return; }
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';
                for (const line of lines) {
                    if (!line.startsWith('data: ')) continue;
                    const data = line.slice(6).trim();
                    if (data === '[DONE]') { onDone(); return; }
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.text) onChunk(parsed.text);
                        if (parsed.error) onError(parsed.error);
                    } catch { /* skip malformed */ }
                }
            }
        }).catch((e) => { if (e.name !== 'AbortError') onError(e.message); });

        return () => ctrl.abort();
    },

    // 5. Progress report for a project
    generateReport: (projectId: number) =>
        api.post(`/ai/generate-report/${projectId}`),

    // 6. Invoice insights & anomaly detection
    invoiceInsights: () =>
        api.get('/ai/invoice-insights'),

    // 7. Email drafter
    draftEmail: (type: 'payment_reminder' | 'quotation_send' | 'project_update', data: Record<string, unknown>) =>
        api.post('/ai/draft-email', { type, data }),
};

export default api;
