import { Router, Request, Response } from 'express';
import { authMiddleware, requireStaff } from '../../shared/middleware/auth';
import { hourlyLimit } from '../../shared/middleware/limit';
import { query } from '../../shared/infra/database';
import { anthropic, aiReady, AI_MODEL } from './anthropicClient';

const router = Router();
router.use(authMiddleware, requireStaff, (_req, res, next) => (aiReady() ? next() : res.status(503).json({ error: 'AI belum diaktifkan di server ini' })), hourlyLimit(Number(process.env.AI_HOURLY_LIMIT) || 30));

// ─── 1. AI Project Scoping ────────────────────────────────────────────────────
// POST /api/ai/scope-project
// Input: { description: string }
// Output: { tasks, budget, timeline, risks }
router.post('/scope-project', async (req: Request, res: Response) => {
    const { description } = req.body;
    if (!description) return res.status(400).json({ error: 'description is required' });

    try {
        const message = await anthropic.messages.create({
            model: AI_MODEL,
            max_tokens: 1500,
            messages: [{
                role: 'user',
                content: `Kamu adalah konsultan agency software profesional. Berdasarkan deskripsi project berikut, buat breakdown lengkap dalam format JSON.

Deskripsi project: "${description}"

Jawab HANYA dengan JSON valid (tanpa markdown, tanpa penjelasan):
{
  "tasks": [
    { "title": string, "description": string, "estimated_hours": number, "priority": "Low"|"Medium"|"High"|"Urgent" }
  ],
  "budget_estimate": {
    "min": number,
    "max": number,
    "currency": "IDR",
    "breakdown": string
  },
  "timeline": {
    "weeks": number,
    "phases": [{ "name": string, "duration_weeks": number }]
  },
  "risks": [string]
}`
            }]
        });

        const content = message.content[0];
        if (content.type !== 'text') return res.status(500).json({ error: 'Invalid AI response' });

        const parsed = JSON.parse(content.text.trim());
        res.json(parsed);
    } catch (err) {
        console.error('[AI scope-project]', err);
        res.status(500).json({ error: 'AI request failed' });
    }
});

// ─── 2. AI Quotation Generator ────────────────────────────────────────────────
// POST /api/ai/generate-quotation
// Input: { client_name, project_title, description, tasks?: [], budget?: number }
// Output: { quotation_text, items, terms }
router.post('/generate-quotation', async (req: Request, res: Response) => {
    const { client_name, project_title, description, tasks, budget } = req.body;
    if (!client_name || !project_title) {
        return res.status(400).json({ error: 'client_name and project_title are required' });
    }

    try {
        const message = await anthropic.messages.create({
            model: AI_MODEL,
            max_tokens: 2000,
            messages: [{
                role: 'user',
                content: `Buat dokumen quotation profesional untuk agency software dalam format JSON.

Data:
- Client: ${client_name}
- Project: ${project_title}
- Deskripsi: ${description || '-'}
- Tasks: ${tasks ? JSON.stringify(tasks) : 'tidak ada'}
- Budget: ${budget ? `Rp ${budget.toLocaleString('id-ID')}` : 'belum ditentukan'}

Jawab HANYA dengan JSON valid:
{
  "scope_of_work": string,
  "deliverables": [string],
  "line_items": [
    { "item": string, "description": string, "quantity": number, "unit": string, "unit_price": number, "total": number }
  ],
  "subtotal": number,
  "tax_percent": number,
  "tax_amount": number,
  "grand_total": number,
  "payment_terms": string,
  "validity_days": number,
  "terms_and_conditions": [string],
  "notes": string
}`
            }]
        });

        const content = message.content[0];
        if (content.type !== 'text') return res.status(500).json({ error: 'Invalid AI response' });

        const parsed = JSON.parse(content.text.trim());
        res.json(parsed);
    } catch (err) {
        console.error('[AI generate-quotation]', err);
        res.status(500).json({ error: 'AI request failed' });
    }
});

// ─── 3. Smart Task Prioritization ─────────────────────────────────────────────
// POST /api/ai/prioritize-tasks
// Input: { project_id? } — if omitted, uses all tasks
// Output: { prioritized, reasoning }
router.post('/prioritize-tasks', async (req: Request, res: Response) => {
    const { project_id } = req.body;

    try {
        const tasksResult = project_id
            ? await query(`
                SELECT t.*, u.name as assignee_name, p.name as project_name, p.end_date as project_deadline
                FROM tasks t
                LEFT JOIN users u ON t.assigned_to = u.id
                LEFT JOIN projects p ON t.project_id = p.id
                WHERE t.project_id = $1 AND t.status != 'Done'
              `, [project_id])
            : await query(`
                SELECT t.*, u.name as assignee_name, p.name as project_name, p.end_date as project_deadline
                FROM tasks t
                LEFT JOIN users u ON t.assigned_to = u.id
                LEFT JOIN projects p ON t.project_id = p.id
                WHERE t.status != 'Done'
                ORDER BY t.due_date ASC NULLS LAST
                LIMIT 50
              `);

        const tasks = tasksResult.rows;
        if (tasks.length === 0) return res.json({ prioritized: [], reasoning: 'Tidak ada task aktif' });

        const message = await anthropic.messages.create({
            model: AI_MODEL,
            max_tokens: 1500,
            messages: [{
                role: 'user',
                content: `Kamu adalah project manager profesional. Analisis tasks berikut dan buat rekomendasi prioritas.

Tasks saat ini:
${JSON.stringify(tasks.map(t => ({
    id: t.id,
    title: t.title,
    project: t.project_name,
    status: t.status,
    priority: t.priority,
    due_date: t.due_date,
    project_deadline: t.project_deadline,
    assignee: t.assignee_name
})), null, 2)}

Hari ini: ${new Date().toISOString().split('T')[0]}

Jawab HANYA dengan JSON valid:
{
  "prioritized": [
    {
      "task_id": number,
      "title": string,
      "recommended_priority": "Urgent"|"High"|"Medium"|"Low",
      "reason": string,
      "action": string
    }
  ],
  "summary": string,
  "warnings": [string]
}`
            }]
        });

        const content = message.content[0];
        if (content.type !== 'text') return res.status(500).json({ error: 'Invalid AI response' });

        const parsed = JSON.parse(content.text.trim());
        res.json(parsed);
    } catch (err) {
        console.error('[AI prioritize-tasks]', err);
        res.status(500).json({ error: 'AI request failed' });
    }
});

// ─── 4. AI Chat Assistant (SSE Streaming) ─────────────────────────────────────
// POST /api/ai/chat
// Input: { messages: [{role, content}], context?: string }
// Output: SSE stream of text chunks
router.post('/chat', async (req: Request, res: Response) => {
    const { messages, context } = req.body;
    if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'messages array is required' });
    }

    // Fetch DB context for the assistant
    let dbContext = '';
    try {
        const [projects, tasks, invoices] = await Promise.all([
            query('SELECT id, name, status, progress, budget FROM projects ORDER BY created_at DESC LIMIT 10'),
            query(`SELECT t.id, t.title, t.status, t.priority, p.name as project_name
                   FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
                   WHERE t.status != 'Done' ORDER BY t.due_date ASC NULLS LAST LIMIT 20`),
            query(`SELECT i.id, i.invoice_number, i.amount, i.status, i.due_date, u.name as client_name
                   FROM invoices i LEFT JOIN users u ON i.client_id = u.id ORDER BY i.created_at DESC LIMIT 10`)
        ]);
        dbContext = `
Data terkini dari sistem:
- Projects: ${JSON.stringify(projects.rows)}
- Active Tasks: ${JSON.stringify(tasks.rows)}
- Invoices: ${JSON.stringify(invoices.rows)}
`;
    } catch {
        dbContext = 'Data sistem tidak tersedia.';
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
        const stream = anthropic.messages.stream({
            model: AI_MODEL,
            max_tokens: 1000,
            system: `Kamu adalah AI assistant untuk AgencyFlow, platform manajemen project agency.
Kamu memiliki akses ke data real-time dari sistem:
${dbContext}
${context ? `\nKonteks tambahan: ${context}` : ''}

Jawab pertanyaan user dengan akurat berdasarkan data di atas. Gunakan Bahasa Indonesia. Jawab ringkas tapi informatif.`,
            messages: messages.slice(-10),
        });

        for await (const chunk of stream) {
            if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
                res.write(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`);
            }
        }
        res.write('data: [DONE]\n\n');
        res.end();
    } catch (err) {
        console.error('[AI chat]', err);
        res.write(`data: ${JSON.stringify({ error: 'AI request failed' })}\n\n`);
        res.end();
    }
});

// ─── 5. AI Progress Report Generator ──────────────────────────────────────────
// POST /api/ai/generate-report/:projectId
// Output: { report_text, sections, recommendations }
router.post('/generate-report/:projectId', async (req: Request, res: Response) => {
    const { projectId } = req.params;

    try {
        const [projectResult, tasksResult, invoicesResult, timeLogsResult] = await Promise.all([
            query('SELECT p.*, u.name as client_name FROM projects p LEFT JOIN users u ON p.client_id = u.id WHERE p.id = $1', [projectId]),
            query('SELECT * FROM tasks WHERE project_id = $1 ORDER BY status', [projectId]),
            query('SELECT * FROM invoices WHERE project_id = $1', [projectId]),
            query(`SELECT tl.*, u.name as user_name, t.title as task_title
                   FROM time_logs tl LEFT JOIN users u ON tl.user_id = u.id LEFT JOIN tasks t ON tl.task_id = t.id
                   WHERE t.project_id = $1`, [projectId])
        ]);

        if (projectResult.rows.length === 0) return res.status(404).json({ error: 'Project not found' });

        const project = projectResult.rows[0];
        const tasks = tasksResult.rows;
        const invoices = invoicesResult.rows;
        const timeLogs = timeLogsResult.rows;

        const taskStats = {
            total: tasks.length,
            done: tasks.filter(t => t.status === 'Done').length,
            inProgress: tasks.filter(t => t.status === 'In Progress').length,
            todo: tasks.filter(t => t.status === 'To Do' || t.status === 'Backlog').length,
            review: tasks.filter(t => t.status === 'Review').length,
        };

        const totalBilled = invoices.reduce((s, i) => s + parseFloat(i.amount || 0), 0);
        const totalPaid = invoices.filter(i => i.status === 'Paid').reduce((s, i) => s + parseFloat(i.amount || 0), 0);
        const totalHours = timeLogs.reduce((s, l) => s + (l.duration_minutes || 0), 0) / 60;

        const message = await anthropic.messages.create({
            model: AI_MODEL,
            max_tokens: 2000,
            messages: [{
                role: 'user',
                content: `Buat laporan progress project profesional untuk klien dalam format JSON.

Data Project:
- Nama: ${project.name}
- Klien: ${project.client_name || 'N/A'}
- Status: ${project.status}
- Progress: ${project.progress}%
- Budget: Rp ${(project.budget || 0).toLocaleString('id-ID')}
- Start: ${project.start_date || 'N/A'}
- Deadline: ${project.end_date || 'N/A'}
- Task Stats: ${JSON.stringify(taskStats)}
- Total Billed: Rp ${totalBilled.toLocaleString('id-ID')}
- Total Paid: Rp ${totalPaid.toLocaleString('id-ID')}
- Total Hours Logged: ${totalHours.toFixed(1)} jam

Tasks detail: ${JSON.stringify(tasks.map(t => ({ title: t.title, status: t.status, priority: t.priority, due_date: t.due_date })))}

Jawab HANYA dengan JSON valid:
{
  "executive_summary": string,
  "sections": [
    { "title": string, "content": string }
  ],
  "accomplishments": [string],
  "in_progress": [string],
  "upcoming": [string],
  "risks": [string],
  "recommendations": [string],
  "overall_health": "On Track"|"At Risk"|"Behind Schedule"|"Completed",
  "health_reason": string
}`
            }]
        });

        const content = message.content[0];
        if (content.type !== 'text') return res.status(500).json({ error: 'Invalid AI response' });

        res.json({
            project_name: project.name,
            generated_at: new Date().toISOString(),
            ...JSON.parse(content.text.trim())
        });
    } catch (err) {
        console.error('[AI generate-report]', err);
        res.status(500).json({ error: 'AI request failed' });
    }
});

// ─── 6. Invoice Anomaly & Insights ────────────────────────────────────────────
// GET /api/ai/invoice-insights
// Output: { anomalies, overdue_risk, recommendations, stats }
router.get("/invoice-insights", async (_req: Request, res: Response) => {
    try {
        const invoicesResult = await query(`
            SELECT i.*, u.name as client_name, p.name as project_name,
                   CURRENT_DATE - i.due_date as days_overdue
            FROM invoices i
            LEFT JOIN users u ON i.client_id = u.id
            LEFT JOIN projects p ON i.project_id = p.id
            ORDER BY i.created_at DESC
        `);

        const invoices = invoicesResult.rows;
        if (invoices.length === 0) return res.json({ anomalies: [], recommendations: [], stats: {} });

        const message = await anthropic.messages.create({
            model: AI_MODEL,
            max_tokens: 1200,
            messages: [{
                role: 'user',
                content: `Analisis data invoice berikut dan identifikasi anomali, risiko, serta rekomendasi.

Tanggal hari ini: ${new Date().toISOString().split('T')[0]}

Data Invoice:
${JSON.stringify(invoices.map(i => ({
    id: i.id,
    number: i.invoice_number,
    client: i.client_name,
    project: i.project_name,
    amount: i.amount,
    status: i.status,
    due_date: i.due_date,
    days_overdue: i.days_overdue,
    created_at: i.created_at
})), null, 2)}

Jawab HANYA dengan JSON valid:
{
  "stats": {
    "total_invoices": number,
    "total_value": number,
    "paid_value": number,
    "pending_value": number,
    "overdue_value": number,
    "collection_rate_percent": number
  },
  "anomalies": [
    {
      "invoice_id": number,
      "invoice_number": string,
      "type": "overdue"|"payment_risk"|"unusual_amount"|"long_pending",
      "severity": "low"|"medium"|"high",
      "description": string
    }
  ],
  "overdue_risk": [
    { "client_name": string, "total_at_risk": number, "reason": string }
  ],
  "recommendations": [string],
  "overall_health": "Healthy"|"Warning"|"Critical"
}`
            }]
        });

        const content = message.content[0];
        if (content.type !== 'text') return res.status(500).json({ error: 'Invalid AI response' });

        res.json(JSON.parse(content.text.trim()));
    } catch (err) {
        console.error('[AI invoice-insights]', err);
        res.status(500).json({ error: 'AI request failed' });
    }
});

// ─── 7. AI Email Drafter ──────────────────────────────────────────────────────
// POST /api/ai/draft-email
// Input: { type: "payment_reminder"|"quotation_send"|"project_update", data: {} }
// Output: { subject, body, tone }
router.post('/draft-email', async (req: Request, res: Response) => {
    const { type, data } = req.body;
    if (!type || !data) return res.status(400).json({ error: 'type and data are required' });

    const prompts: Record<string, string> = {
        payment_reminder: `Buat email pengingat pembayaran invoice yang profesional tapi tetap sopan.
Data: Invoice #${data.invoice_number}, Klien: ${data.client_name}, Jumlah: Rp ${Number(data.amount || 0).toLocaleString('id-ID')},
Due date: ${data.due_date}, Status: ${data.status}, Days overdue: ${data.days_overdue || 0}`,

        quotation_send: `Buat email pengiriman quotation yang menarik dan profesional.
Data: Klien: ${data.client_name}, Project: ${data.project_title},
Total: Rp ${Number(data.amount || 0).toLocaleString('id-ID')}, Validity: ${data.validity_days || 14} hari`,

        project_update: `Buat email update progress project yang informatif untuk klien.
Data: Project: ${data.project_name}, Klien: ${data.client_name},
Progress: ${data.progress}%, Status: ${data.status}, Next milestone: ${data.next_milestone || 'N/A'}`
    };

    const prompt = prompts[type];
    if (!prompt) return res.status(400).json({ error: 'Invalid email type' });

    try {
        const message = await anthropic.messages.create({
            model: AI_MODEL,
            max_tokens: 1000,
            messages: [{
                role: 'user',
                content: `${prompt}

Perusahaan pengirim: AgencyFlow Digital Agency
Gunakan Bahasa Indonesia yang profesional.

Jawab HANYA dengan JSON valid:
{
  "subject": string,
  "greeting": string,
  "body": string,
  "closing": string,
  "signature": string,
  "tone": "formal"|"friendly"|"urgent",
  "tips": string
}`
            }]
        });

        const content = message.content[0];
        if (content.type !== 'text') return res.status(500).json({ error: 'Invalid AI response' });

        res.json(JSON.parse(content.text.trim()));
    } catch (err) {
        console.error('[AI draft-email]', err);
        res.status(500).json({ error: 'AI request failed' });
    }
});

export default router;
