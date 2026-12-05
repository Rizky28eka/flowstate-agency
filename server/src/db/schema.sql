-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users Table (Authentication & Authorization)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'member' CHECK (role IN ('superadmin', 'admin', 'member', 'client')),
  avatar_url VARCHAR(500),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Projects Table (Updated with user relations)
CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  client_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status VARCHAR(50) DEFAULT 'In Progress' CHECK (status IN ('In Progress', 'Completed', 'On Hold', 'Cancelled')),
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  budget DECIMAL(12, 2),
  start_date DATE,
  end_date DATE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tasks Table
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'To Do' CHECK (status IN ('Backlog', 'To Do', 'In Progress', 'Review', 'Done')),
  priority VARCHAR(50) DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  due_date DATE,
  estimated_hours DECIMAL(5, 2),
  actual_hours DECIMAL(5, 2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Invoices Table
CREATE TABLE IF NOT EXISTS invoices (
  id SERIAL PRIMARY KEY,
  project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
  client_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  status VARCHAR(50) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Paid', 'Overdue', 'Cancelled')),
  due_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Quotations Table
CREATE TABLE IF NOT EXISTS quotations (
  id SERIAL PRIMARY KEY,
  client_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  amount DECIMAL(12, 2),
  status VARCHAR(50) DEFAULT 'Draft' CHECK (status IN ('Draft', 'Sent', 'Accepted', 'Rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Time Logs Table
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS time_logs (
  id SERIAL PRIMARY KEY,
  task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_project_id ON invoices(project_id);
CREATE INDEX IF NOT EXISTS idx_time_logs_task_id ON time_logs(task_id);

-- =============================================
-- SEED DATA
-- =============================================

-- Users: admin (password: admin123) + staff + clients
INSERT INTO users (email, password_hash, name, role) VALUES
('admin@agencyflow.com', '$2b$10$AaB266oyPzI.zr8zWofhs.nKVLb/w5r2.IlQwk3SDFNig9uYXu6pq', 'Super Admin', 'superadmin'),
('budi@agencyflow.com',  '$2b$10$AaB266oyPzI.zr8zWofhs.nKVLb/w5r2.IlQwk3SDFNig9uYXu6pq', 'Budi Santoso', 'admin'),
('sari@agencyflow.com',  '$2b$10$AaB266oyPzI.zr8zWofhs.nKVLb/w5r2.IlQwk3SDFNig9uYXu6pq', 'Sari Dewi', 'member'),
('rian@agencyflow.com',  '$2b$10$AaB266oyPzI.zr8zWofhs.nKVLb/w5r2.IlQwk3SDFNig9uYXu6pq', 'Rian Pratama', 'member'),
('client1@example.com', '$2b$10$K4SdXOYm1SQoySR9qNcISuzD6xrhRvRQPqzMLTlpIx9qGHGEF3hxS', 'PT Maju Bersama', 'client'),
('client2@example.com', '$2b$10$K4SdXOYm1SQoySR9qNcISuzD6xrhRvRQPqzMLTlpIx9qGHGEF3hxS', 'CV Teknologi Nusantara', 'client'),
('client3@example.com', '$2b$10$K4SdXOYm1SQoySR9qNcISuzD6xrhRvRQPqzMLTlpIx9qGHGEF3hxS', 'Startup Inovasi Digital', 'client')
ON CONFLICT (email) DO NOTHING;

-- Projects
INSERT INTO projects (name, description, client_id, status, progress, budget, start_date, end_date, created_by) VALUES
('Website Redesign PT Maju Bersama', 'Redesain total website korporat dengan UI/UX modern dan responsif', 5, 'In Progress', 65, 45000000, '2026-10-01', '2026-12-31', 1),
('Mobile App CV Teknologi Nusantara', 'Pengembangan aplikasi iOS dan Android untuk manajemen inventori', 6, 'In Progress', 30, 85000000, '2026-11-01', '2027-03-31', 1),
('Sistem ERP Startup Inovasi Digital', 'Implementasi sistem ERP custom untuk operasional bisnis', 7, 'On Hold', 15, 120000000, '2026-09-01', '2027-06-30', 2),
('Branding & Identity PT Maju Bersama', 'Rebrand lengkap termasuk logo, guideline, dan aset visual', 5, 'Completed', 100, 25000000, '2026-07-01', '2026-09-30', 2),
('Landing Page Startup Inovasi Digital', 'Landing page high-converting untuk campaign produk baru', 7, 'In Progress', 80, 15000000, '2026-11-15', '2026-12-15', 1)
ON CONFLICT DO NOTHING;

-- Tasks untuk Project 1 (Website Redesign)
INSERT INTO tasks (project_id, title, description, status, priority, assigned_to, due_date, estimated_hours) VALUES
(1, 'Wireframe Homepage', 'Buat wireframe halaman utama dengan 3 varian layout', 'Done', 'High', 3, '2026-10-15', 16),
(1, 'Desain UI Homepage', 'Implementasi desain berdasarkan wireframe yang disetujui', 'Done', 'High', 3, '2026-10-25', 24),
(1, 'Frontend Development - Homepage', 'Coding HTML/CSS/JS untuk halaman utama', 'In Progress', 'High', 4, '2026-11-10', 32),
(1, 'Frontend Development - About Page', 'Coding halaman tentang kami', 'In Progress', 'Medium', 4, '2026-11-15', 20),
(1, 'Frontend Development - Services Page', 'Coding halaman layanan', 'To Do', 'Medium', 4, '2026-11-25', 24),
(1, 'Integration CMS', 'Integrasi dengan headless CMS untuk konten dinamis', 'To Do', 'High', 3, '2026-12-05', 40),
(1, 'Testing & QA', 'Pengujian cross-browser dan responsivitas', 'Backlog', 'Medium', 3, '2026-12-20', 16),
(1, 'Deploy ke Production', 'Setup server dan deployment final', 'Backlog', 'Urgent', 1, '2026-12-30', 8);

-- Tasks untuk Project 2 (Mobile App)
INSERT INTO tasks (project_id, title, description, status, priority, assigned_to, due_date, estimated_hours) VALUES
(2, 'Analisis Kebutuhan', 'Dokumentasi kebutuhan fitur dari stakeholder', 'Done', 'Urgent', 2, '2026-11-10', 24),
(2, 'Desain Arsitektur Sistem', 'Rancangan teknis arsitektur backend dan mobile', 'Done', 'High', 2, '2026-11-20', 32),
(2, 'Setup React Native Project', 'Inisialisasi project dengan boilerplate yang tepat', 'In Progress', 'High', 4, '2026-11-30', 16),
(2, 'Modul Autentikasi', 'Login, register, dan manajemen sesi pengguna', 'To Do', 'High', 4, '2026-12-15', 40),
(2, 'Modul Inventori', 'CRUD produk, stok, dan kategori', 'To Do', 'High', 3, '2027-01-15', 80),
(2, 'Modul Laporan', 'Dashboard analitik dan export laporan PDF', 'Backlog', 'Medium', 3, '2027-02-15', 60);

-- Tasks untuk Project 5 (Landing Page)
INSERT INTO tasks (project_id, title, description, status, priority, assigned_to, due_date, estimated_hours) VALUES
(5, 'Copywriting Content', 'Penulisan teks marketing untuk semua section', 'Done', 'High', 3, '2026-11-20', 12),
(5, 'Desain Landing Page', 'Desain visual dengan Figma', 'Done', 'High', 3, '2026-11-25', 16),
(5, 'Frontend Coding', 'Implementasi kode dari desain', 'In Progress', 'High', 4, '2026-12-05', 24),
(5, 'Integrasi Form Lead', 'Setup form dengan notifikasi email', 'To Do', 'Medium', 4, '2026-12-10', 8),
(5, 'Optimasi SEO & Performance', 'Meta tags, sitemap, dan optimasi kecepatan', 'Backlog', 'Medium', 2, '2026-12-13', 8);

-- Invoices
INSERT INTO invoices (project_id, client_id, invoice_number, amount, status, due_date) VALUES
(1, 5, 'INV-2026-001', 15000000, 'Paid',    '2026-10-15'),
(1, 5, 'INV-2026-002', 15000000, 'Paid',    '2026-11-15'),
(1, 5, 'INV-2026-003', 15000000, 'Pending', '2026-12-31'),
(2, 6, 'INV-2026-004', 30000000, 'Paid',    '2026-11-20'),
(2, 6, 'INV-2026-005', 27500000, 'Pending', '2027-01-20'),
(3, 7, 'INV-2026-006', 40000000, 'Overdue', '2026-11-01'),
(4, 5, 'INV-2026-007', 25000000, 'Paid',    '2026-09-30'),
(5, 7, 'INV-2026-008',  7500000, 'Pending', '2026-12-10'),
(5, 7, 'INV-2026-009',  7500000, 'Overdue', '2026-11-30')
ON CONFLICT DO NOTHING;

-- Quotations
INSERT INTO quotations (client_id, title, description, amount, status) VALUES
(5, 'Maintenance Website Tahunan', 'Layanan pemeliharaan dan update konten website selama 12 bulan', 18000000, 'Sent'),
(6, 'Pengembangan Fitur Push Notification', 'Tambahan fitur notifikasi real-time untuk mobile app', 12000000, 'Draft'),
(7, 'Integrasi Payment Gateway', 'Integrasi Midtrans dan DOKU untuk sistem ERP', 8500000, 'Accepted'),
(5, 'SEO & Digital Marketing 6 Bulan', 'Paket optimasi SEO dan pengelolaan media sosial', 24000000, 'Rejected'),
(6, 'Modul HR & Payroll', 'Pengembangan modul kepegawaian dan penggajian', 55000000, 'Draft')
ON CONFLICT DO NOTHING;

-- Time Logs sample data
INSERT INTO time_logs (task_id, user_id, start_time, end_time, duration_minutes, description) VALUES
(1, 3, '2026-10-10 09:00:00+07', '2026-10-10 13:00:00+07', 240, 'Membuat wireframe awal dan diskusi tim'),
(1, 3, '2026-10-11 09:00:00+07', '2026-10-11 13:00:00+07', 240, 'Revisi wireframe berdasarkan feedback klien'),
(2, 3, '2026-10-15 09:00:00+07', '2026-10-15 17:00:00+07', 480, 'Desain homepage - hero section dan navigasi'),
(2, 3, '2026-10-16 09:00:00+07', '2026-10-16 17:00:00+07', 480, 'Desain homepage - konten dan footer'),
(3, 4, '2026-10-26 09:00:00+07', '2026-10-26 17:00:00+07', 480, 'Setup project dan coding struktur HTML'),
(3, 4, '2026-10-27 09:00:00+07', '2026-10-27 17:00:00+07', 480, 'Styling CSS dan animasi'),
(9, 2, '2026-11-05 09:00:00+07', '2026-11-05 15:00:00+07', 360, 'Workshop requirement dengan klien'),
(10, 2, '2026-11-12 09:00:00+07', '2026-11-12 17:00:00+07', 480, 'Dokumentasi arsitektur dan ERD database')
ON CONFLICT DO NOTHING;
