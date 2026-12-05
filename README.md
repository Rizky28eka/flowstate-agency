<div align="right">

**English** · [Bahasa Indonesia](README.id.md)

</div>

# AgencyFlow — Agency Project and Client Management

[![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev) [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org) [![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com) [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org) [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

**AgencyFlow** brings quotations, projects, tasks and invoices of a software or creative agency into one web app, with a separate portal where clients follow their own work.

## Table of contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Status](#status)
- [Repository structure](#repository-structure)
- [Author](#author)

## Features

**Work**
- Quotations that move from Draft to Sent to Accepted or Rejected, and convert into a project once.
- Projects with a Kanban board, task assignment and a work timer.
- Invoices with status, filtering and print or save as PDF.

**People**
- Roles: superadmin, admin, member and client. New sign-ups are clients.
- Team page to create accounts, change roles, deactivate and reset passwords.
- Client portal: own projects, quotations to approve or reject, and invoices.

**AI (needs an Anthropic API key)**
- Project scoping, quotation drafts, task prioritisation, reports, chat and email drafts.

## Screenshots

Screenshots use **demo data** from a local run. The interface may mix Indonesian and English.

| Dashboard | Quotations | Client portal |
|---|---|---|
| <img src="docs/screenshots/dashboard.jpg" alt="Dashboard" width="260" /> | <img src="docs/screenshots/quotations.jpg" alt="Quotations" width="260" /> | <img src="docs/screenshots/client-portal.jpg" alt="Client portal" width="260" /> |

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>React + Vite"] -- "REST /api" --> E["Express API<br/>auth and roles"]
    E --> D[("PostgreSQL")]
    E --> A["Anthropic API"]
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router |
| Backend | Node.js, Express, TypeScript, JWT, bcrypt |
| Database | PostgreSQL |
| AI | Anthropic SDK |

## Getting started

Requirements: Node.js 20+ and PostgreSQL.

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

Create `server/.env` from `server/.env.example`; `JWT_SECRET` is required. Register in the app, then promote your account:

```bash
psql -d agencyflow -c "UPDATE users SET role='superadmin' WHERE email='you@example.com';"
```

`seed.sql` adds sample data and accounts; never load it in production. Tests: `npm test` inside `server/` against a disposable database.

## Status

In development, **not production ready**. Remaining work is listed in [docs/production-readiness.md](docs/production-readiness.md): restricted CORS, rate limiting, production migrations, CI and a deployment guide.

## Repository structure

```text
.
├── frontend/   React web app
├── server/     Express API and tests
└── docs/       Notes and screenshots
```

## Author

**Rizky Eka Haryadi**  
[GitHub](https://github.com/Rizky28eka) · [LinkedIn](https://linkedin.com/in/rizkyeka)
