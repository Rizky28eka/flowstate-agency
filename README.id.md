<div align="right">

[English](README.md) · **Bahasa Indonesia**

</div>

# AgencyFlow — Agency Project and Client Management

[![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev) [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org) [![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com) [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org) [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

**AgencyFlow** menyatukan quotation, proyek, task, dan invoice sebuah agency software atau kreatif dalam satu aplikasi web, dengan portal terpisah tempat klien memantau pekerjaannya sendiri.

## Daftar isi

- [Fitur](#fitur)
- [Tangkapan layar](#tangkapan-layar)
- [Arsitektur](#arsitektur)
- [Teknologi](#teknologi)
- [Memulai](#memulai)
- [Status](#status)
- [Struktur repositori](#struktur-repositori)
- [Pembuat](#pembuat)

## Fitur

**Pekerjaan**
- Quotation dari Draft, Sent, hingga Accepted atau Rejected, dan hanya bisa dikonversi menjadi proyek satu kali.
- Proyek dengan papan Kanban, penugasan task, dan timer kerja.
- Invoice dengan status, filter, serta cetak atau simpan PDF.

**Pengguna**
- Role superadmin, admin, member, dan client. Pendaftar baru menjadi client.
- Halaman Team untuk membuat akun, mengubah role, menonaktifkan, dan mereset password.
- Portal klien: proyek sendiri, setujui atau tolak quotation, dan invoice.

**AI (butuh API key Anthropic)**
- Scoping proyek, draf quotation, prioritas task, laporan, chat, dan draf email.

## Tangkapan layar

Tangkapan layar memakai **data contoh** dari uji lokal. Antarmuka bisa bercampur bahasa Indonesia dan Inggris.

| Dasbor | Quotation | Portal klien |
|---|---|---|
| <img src="docs/screenshots/dashboard.jpg" alt="Dasbor" width="260" /> | <img src="docs/screenshots/quotations.jpg" alt="Quotation" width="260" /> | <img src="docs/screenshots/client-portal.jpg" alt="Portal klien" width="260" /> |

## Arsitektur

```mermaid
flowchart LR
    B["Browser<br/>React + Vite"] -- "REST /api" --> E["Express API<br/>auth and roles"]
    E --> D[("PostgreSQL")]
    E --> A["Anthropic API"]
```

## Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router |
| Backend | Node.js, Express, TypeScript, JWT, bcrypt |
| Database | PostgreSQL |
| AI | Anthropic SDK |

## Memulai

Kebutuhan: Node.js 20+ dan PostgreSQL.

```bash
git clone https://github.com/Rizky28eka/flowstate-agency.git
cd flowstate-agency
npm ci --ignore-scripts

createdb agencyflow
psql -d agencyflow -f server/src/db/schema.sql
psql -d agencyflow -f server/src/db/seed.sql   # sample data, local only
cp server/.env.example server/.env

npm run dev   # web :5173, API :5001
```

Buat `server/.env` dari `server/.env.example`; `JWT_SECRET` wajib diisi. Daftar lewat aplikasi, lalu naikkan akunmu:

```bash
psql -d agencyflow -c "UPDATE users SET role='superadmin' WHERE email='kamu@example.com';"
```

`seed.sql` mengisi data dan akun contoh; jangan dimuat di produksi. Test: `npm test` di dalam `server/` dengan database sekali pakai.

## Status

Masih dikembangkan, **belum siap produksi**. Sisa pekerjaan ada di [docs/production-readiness.md](docs/production-readiness.md): pembatasan CORS, rate limit, migrasi produksi, CI, dan panduan deploy.

## Struktur repositori

```text
.
├── frontend/   React web app
├── server/     Express API and tests
└── docs/       Notes and screenshots
```

## Pembuat

**Rizky Eka Haryadi**  
[GitHub](https://github.com/Rizky28eka) · [LinkedIn](https://linkedin.com/in/rizkyeka)
