import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { useRef } from 'react'
import { useInView } from 'framer-motion'

const expo = [0.16, 1, 0.3, 1] as const

// ── Logo ─────────────────────────────────────────────────────────────────────
function Logo({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M10 1 L18.5 5.5 V14.5 L10 19 L1.5 14.5 V5.5 Z" fill="oklch(0.84 0.23 128)" />
      <path d="M6.5 10 L10 7.2 L13.5 10 L10 12.8 Z" fill="white" />
    </svg>
  )
}

// ── Light-mode app screenshot ─────────────────────────────────────────────────
function AppScreenshot() {
  const projects = [
    { name: 'Website Redesign', client: 'PT Maju Bersama', pct: 65, status: 'In Progress', tags: ['Design', 'Frontend', 'React'] },
    { name: 'Mobile App Development', client: 'CV Teknologi Nusantara', pct: 30, status: 'In Progress', tags: ['React Native', 'iOS', 'Android'] },
    { name: 'Sistem ERP Custom', client: 'Startup Inovasi Digital', pct: 15, status: 'On Hold', tags: ['Backend', 'PostgreSQL'] },
    { name: 'Landing Page Campaign', client: 'Startup Inovasi Digital', pct: 80, status: 'In Progress', tags: ['Design', 'Next.js'] },
  ]

  const tagColor: Record<string, string> = {
    Design: 'oklch(0.84 0.23 128 / 0.18)',
    Frontend: 'oklch(0.60 0.15 220 / 0.15)',
    React: 'oklch(0.60 0.15 220 / 0.15)',
    'React Native': 'oklch(0.60 0.15 220 / 0.15)',
    iOS: 'oklch(0.70 0.10 290 / 0.15)',
    Android: 'oklch(0.62 0.17 155 / 0.15)',
    Backend: 'oklch(0.70 0.10 50 / 0.15)',
    PostgreSQL: 'oklch(0.60 0.15 220 / 0.15)',
    'Next.js': 'oklch(0.20 0 0 / 0.08)',
  }
  const tagTextColor: Record<string, string> = {
    Design: 'oklch(0.42 0.15 128)',
    Frontend: 'oklch(0.35 0.12 220)',
    React: 'oklch(0.35 0.12 220)',
    'React Native': 'oklch(0.35 0.12 220)',
    iOS: 'oklch(0.35 0.12 290)',
    Android: 'oklch(0.32 0.12 155)',
    Backend: 'oklch(0.42 0.10 50)',
    PostgreSQL: 'oklch(0.35 0.12 220)',
    'Next.js': 'oklch(0.20 0 0)',
  }

  const statusConfig: Record<string, { bg: string; text: string; dot: string }> = {
    'In Progress': { bg: 'oklch(0.84 0.23 128 / 0.18)', text: 'oklch(0.42 0.15 128)', dot: 'oklch(0.84 0.23 128)' },
    'On Hold':    { bg: 'oklch(0.70 0.10 50 / 0.15)',   text: 'oklch(0.42 0.10 50)',  dot: 'oklch(0.72 0.18 80)' },
    'Completed':  { bg: 'oklch(0.62 0.17 155 / 0.15)',  text: 'oklch(0.32 0.12 155)', dot: 'oklch(0.62 0.17 155)' },
  }

  return (
    <div
      className="rounded-2xl overflow-hidden border border-af-line"
      style={{ background: 'white', boxShadow: '0 24px 80px oklch(0 0 0 / 0.14), 0 2px 8px oklch(0 0 0 / 0.06)' }}
    >
      {/* Browser chrome */}
      <div className="flex items-center gap-2 px-4 h-9 border-b border-af-line2" style={{ background: 'oklch(0.97 0 0)' }}>
        <div className="flex gap-1.5">
          {['oklch(0.62 0.17 25)', 'oklch(0.72 0.18 80)', 'oklch(0.62 0.17 145)'].map((c, i) => (
            <div key={i} className="w-3 h-3 rounded-full" style={{ background: c }} />
          ))}
        </div>
        <div className="flex-1 mx-3 h-5 rounded flex items-center justify-center border border-af-line" style={{ background: 'white' }}>
          <span className="text-[9px]" style={{ color: 'oklch(0.60 0 0)' }}>app.agencyflow.id/projects</span>
        </div>
        <div className="w-16" />
      </div>

      {/* App shell */}
      <div className="flex" style={{ height: 340 }}>
        {/* Sidebar */}
        <aside className="w-44 shrink-0 border-r border-af-line2 p-3 flex-col gap-0.5 hidden md:flex" style={{ background: 'oklch(0.985 0 0)' }}>
          <div className="flex items-center gap-1.5 mb-5 px-2">
            <Logo size={14} />
            <span className="text-[11px] font-semibold text-af-ink font-display">AgencyFlow</span>
          </div>

          {[
            { label: 'Dashboard', active: false },
            { label: 'Projects', active: true },
            { label: 'Tasks', active: false },
            { label: 'Clients', active: false },
            { label: 'Invoices', active: false },
            { label: 'AI Assistant', active: false },
          ].map(item => (
            <div
              key={item.label}
              className="text-[11px] px-2 py-1.5 rounded-md"
              style={{
                background: item.active ? 'white' : 'transparent',
                color: item.active ? 'oklch(0.08 0 0)' : 'oklch(0.55 0 0)',
                fontWeight: item.active ? 600 : 400,
                boxShadow: item.active ? '0 1px 3px oklch(0 0 0 / 0.06)' : 'none',
                border: item.active ? '1px solid oklch(0.90 0 0)' : '1px solid transparent',
              }}
            >
              {item.label}
            </div>
          ))}
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-hidden" style={{ background: 'white' }}>
          {/* Top bar */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-af-line2">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px]" style={{ color: 'oklch(0.60 0 0)' }}>Agency /</span>
              <span className="text-[11px] font-semibold text-af-ink">Projects</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-2.5 h-6 rounded-full border border-af-line" style={{ background: 'oklch(0.97 0 0)' }}>
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><circle cx="4.5" cy="4.5" r="3" stroke="oklch(0.60 0 0)" strokeWidth="1.2" /><path d="M7 7L9 9" stroke="oklch(0.60 0 0)" strokeWidth="1.2" strokeLinecap="round" /></svg>
                <span className="text-[9px]" style={{ color: 'oklch(0.60 0 0)' }}>Cari proyek...</span>
              </div>
              <div className="h-6 px-3 rounded-full text-[10px] font-semibold flex items-center" style={{ background: 'oklch(0.84 0.23 128)', color: 'black' }}>
                + New Project
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="px-5 py-3">
            {/* Page heading */}
            <div className="flex items-center justify-between mb-3">
              <h1 className="text-sm font-bold text-af-ink">Projects</h1>
              <span className="text-[10px]" style={{ color: 'oklch(0.60 0 0)' }}>5 proyek aktif</span>
            </div>

            {/* Filter tabs */}
            <div className="flex items-center gap-1.5 mb-3 flex-wrap">
              {[
                { l: 'Semua', active: true },
                { l: 'In Progress  3', active: false },
                { l: 'On Hold  1', active: false },
                { l: 'Completed  1', active: false },
              ].map(tab => (
                <div
                  key={tab.l}
                  className="text-[10px] px-3 py-1 rounded-full cursor-default"
                  style={{
                    background: tab.active ? 'oklch(0.08 0 0)' : 'white',
                    color: tab.active ? 'white' : 'oklch(0.55 0 0)',
                    border: `1px solid ${tab.active ? 'oklch(0.08 0 0)' : 'oklch(0.90 0 0)'}`,
                    fontWeight: tab.active ? 500 : 400,
                  }}
                >
                  {tab.l}
                </div>
              ))}
            </div>

            {/* Filter chips */}
            <div className="flex items-center gap-1.5 mb-3">
              {['Client: Semua ▾', 'Status: Semua ▾', 'Sort: Terbaru ▾'].map(f => (
                <div
                  key={f}
                  className="text-[9px] px-2 py-0.5 rounded border cursor-default"
                  style={{ border: '1px solid oklch(0.88 0 0)', color: 'oklch(0.45 0 0)', background: 'white' }}
                >
                  {f}
                </div>
              ))}
            </div>

            {/* Project rows */}
            <div className="flex flex-col gap-1.5">
              {projects.map(p => {
                const sc = statusConfig[p.status] ?? statusConfig['In Progress']
                return (
                  <div
                    key={p.name}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg border border-af-line2 hover:border-af-line cursor-default group"
                    style={{ background: 'white' }}
                  >
                    <div className="flex-1 min-w-0 flex items-center gap-3">
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-semibold text-af-ink truncate group-hover:text-af-brand transition-colors">{p.name}</span>
                        <span className="text-[9px] truncate" style={{ color: 'oklch(0.60 0 0)' }}>{p.client}</span>
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="hidden lg:flex items-center gap-1 shrink-0">
                      {p.tags.slice(0, 2).map(tag => (
                        <span
                          key={tag}
                          className="text-[9px] px-1.5 py-0.5 rounded"
                          style={{ background: tagColor[tag] ?? 'oklch(0.90 0 0)', color: tagTextColor[tag] ?? 'oklch(0.45 0 0)' }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Status */}
                    <div
                      className="flex items-center gap-1 px-2 py-0.5 rounded-full shrink-0"
                      style={{ background: sc.bg }}
                    >
                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: sc.dot }} />
                      <span className="text-[9px] font-medium" style={{ color: sc.text }}>{p.status}</span>
                    </div>

                    {/* Progress */}
                    <div className="flex items-center gap-1.5 shrink-0 w-20">
                      <div className="flex-1 h-1 rounded-full" style={{ background: 'oklch(0.92 0 0)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${p.pct}%`, background: p.status === 'On Hold' ? 'oklch(0.72 0.18 80)' : 'oklch(0.84 0.23 128)' }}
                        />
                      </div>
                      <span className="text-[9px] w-5 text-right" style={{ color: 'oklch(0.60 0 0)' }}>{p.pct}%</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

// ── Scroll reveal ─────────────────────────────────────────────────────────────
function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  const reduced = useReducedMotion()
  return (
    <motion.div
      ref={ref}
      initial={reduced ? false : { opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: expo }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
const LandingPage = () => {
  const reduced = useReducedMotion()

  return (
    <div className="bg-af-bg text-af-ink font-brand min-h-screen selection:bg-af-brand/20">

      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-50 bg-af-bg/95 border-b border-af-line" style={{ backdropFilter: 'blur(8px)' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-8">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <Logo size={18} />
            <span className="text-sm font-semibold text-af-ink font-display tracking-tight">AgencyFlow</span>
          </Link>

          <div className="hidden md:flex items-center gap-7">
            {['Features', 'Solutions', 'Pricing', 'Changelog', 'Status'].map(item => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="text-sm text-af-muted hover:text-af-ink transition-colors duration-150"
              >
                {item}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link to="/login" className="hidden sm:block text-sm text-af-muted hover:text-af-ink transition-colors">
              Log in
            </Link>
            <Link
              to="/login"
              className="text-sm font-semibold px-4 py-1.5 rounded-full transition-all hover:opacity-90 active:scale-[0.98]"
              style={{ background: 'oklch(0.84 0.23 128)', color: 'black' }}
            >
              Get started
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero text ── */}
      <section className="pt-20 pb-10 text-center px-5">
        <div className="max-w-4xl mx-auto">
          <motion.h1
            initial={reduced ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: expo }}
            className="font-display font-bold text-af-ink text-balance leading-[1.08]"
            style={{
              fontSize: 'clamp(2.6rem, 6.5vw, 5rem)',
              letterSpacing: '-0.03em',
            }}
          >
            Platform terbaik untuk kelola<br />
            semua proyek agensi kamu.
          </motion.h1>

          <motion.p
            initial={reduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: expo }}
            className="mt-4 text-af-muted text-pretty mx-auto leading-relaxed"
            style={{ fontSize: 'clamp(0.95rem, 1.8vw, 1.1rem)', maxWidth: '52ch' }}
          >
            AgencyFlow menyatukan project management, portal klien, dan invoicing
            menjadi satu operating system — sehingga tim kamu selalu in-flow.
          </motion.p>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18, ease: expo }}
            className="mt-7 flex items-center justify-center gap-3"
          >
            <Link
              to="/login"
              className="group flex items-center gap-1.5 text-sm font-semibold px-5 py-2.5 rounded-full transition-all hover:opacity-90 active:scale-[0.98]"
              style={{ background: 'oklch(0.84 0.23 128)', color: 'black' }}
            >
              Start for free
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/login"
              className="text-sm font-semibold px-5 py-2.5 rounded-full transition-all hover:opacity-90 active:scale-[0.98]"
              style={{ background: 'oklch(0.08 0 0)', color: 'white' }}
            >
              Lihat Demo
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── Landscape + screenshot ── */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.3, ease: expo }}
        className="mx-4 sm:mx-8 lg:mx-12 xl:mx-16"
      >
        <div
          className="relative rounded-3xl overflow-hidden"
          style={{
            minHeight: 580,
            background: 'linear-gradient(to bottom, oklch(0.68 0.16 155) 0%, oklch(0.52 0.14 155) 55%, oklch(0.32 0.08 145) 100%)',
          }}
        >
          {/* Landscape background */}
          <img
            src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2000&q=85"
            alt="Green rolling hills landscape"
            className="absolute inset-0 w-full h-full object-cover"
            onError={e => { (e.target as HTMLImageElement).style.opacity = '0' }}
          />

          {/* Top vignette to blend with white page above */}
          <div
            className="absolute top-0 inset-x-0 h-20 pointer-events-none"
            style={{ background: 'linear-gradient(to bottom, oklch(1 0 0 / 0.08), transparent)' }}
          />

          {/* Bottom overlay for social proof readability */}
          <div
            className="absolute bottom-0 inset-x-0 h-28 pointer-events-none"
            style={{ background: 'linear-gradient(to top, oklch(0.08 0 0 / 0.5), transparent)' }}
          />

          {/* Floating app screenshot */}
          <div className="relative z-10 mt-6 mx-auto px-5 sm:px-10 lg:px-16" style={{ maxWidth: 1000 }}>
            <AppScreenshot />
          </div>

          {/* Social proof row inside landscape */}
          <div className="relative z-10 absolute bottom-0 inset-x-0 pb-7 pt-4 text-center">
            <p className="text-xs font-medium text-white/60 mb-4 tracking-widest uppercase">
              Digunakan oleh tim dari
            </p>
            <div className="flex items-center justify-center gap-8 flex-wrap px-6">
              {['Vimeo', 'Uber', 'Stripe', 'Google', 'Revolut'].map(name => (
                <span key={name} className="text-sm font-bold text-white/70 hover:text-white transition-colors cursor-default font-display tracking-tight">
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Features ── */}
      <section id="features" className="py-28 max-w-6xl mx-auto px-5 sm:px-8">
        <Reveal className="text-center mb-16">
          <h2
            className="font-display font-bold text-af-ink text-balance"
            style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', letterSpacing: '-0.03em' }}
          >
            Semua fitur yang dibutuhkan agensi kamu.
          </h2>
          <p className="text-af-muted mt-3 mx-auto" style={{ maxWidth: '50ch' }}>
            Dibangun khusus untuk agensi digital — tidak ada fitur yang tidak terpakai.
          </p>
        </Reveal>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              title: 'Project Management',
              desc: 'Kanban, task list, dan time tracking dalam satu tampilan yang membuat tim selalu sinkron.',
              icon: (
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5" style={{ background: 'oklch(0.84 0.23 128 / 0.15)' }}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <rect x="2" y="2" width="6" height="8" rx="1.5" fill="oklch(0.84 0.23 128)" />
                    <rect x="2" y="12" width="6" height="6" rx="1.5" fill="oklch(0.84 0.23 128 / 0.4)" />
                    <rect x="10" y="2" width="8" height="5" rx="1.5" fill="oklch(0.84 0.23 128 / 0.6)" />
                    <rect x="10" y="9" width="8" height="9" rx="1.5" fill="oklch(0.84 0.23 128 / 0.3)" />
                  </svg>
                </div>
              ),
              accent: 'oklch(0.42 0.15 128)',
            },
            {
              title: 'Client Portal',
              desc: 'Klien bisa login, review progress, approve aset, dan bayar invoice — tanpa email bolak-balik.',
              icon: (
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5" style={{ background: 'oklch(0.60 0.15 220 / 0.12)' }}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <circle cx="10" cy="7" r="3.5" fill="oklch(0.60 0.15 220)" />
                    <path d="M3 17c0-3.866 3.134-7 7-7s7 3.134 7 7" stroke="oklch(0.60 0.15 220)" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
              ),
              accent: 'oklch(0.35 0.12 220)',
            },
            {
              title: 'AI Assistant',
              desc: 'Prioritisasi task otomatis, generate laporan proyek, dan draft email klien dengan satu klik.',
              icon: (
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5" style={{ background: 'oklch(0.70 0.10 290 / 0.12)' }}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 2 L12 8 L18 10 L12 12 L10 18 L8 12 L2 10 L8 8 Z" fill="oklch(0.70 0.10 290)" />
                  </svg>
                </div>
              ),
              accent: 'oklch(0.42 0.10 290)',
            },
          ].map((f, i) => (
            <Reveal key={f.title} delay={i * 0.08}>
              <div
                className="p-7 rounded-2xl border border-af-line hover:border-af-line2 hover:shadow-lg transition-all duration-200 group h-full"
                style={{ background: 'white' }}
              >
                {f.icon}
                <h3 className="text-base font-semibold text-af-ink font-display tracking-tight mb-2">{f.title}</h3>
                <p className="text-sm text-af-muted leading-relaxed">{f.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="solutions" className="py-16 border-t border-af-line2">
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <Reveal className="text-center mb-14">
            <h2
              className="font-display font-bold text-af-ink text-balance"
              style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', letterSpacing: '-0.03em' }}
            >
              Dari kacau ke in-flow, dalam 3 langkah.
            </h2>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-px border border-af-line rounded-2xl overflow-hidden bg-af-line">
            {[
              { n: '01', title: 'Buat Quotation', desc: 'Input detail proyek dan kirim quotation profesional ke klien — semuanya dalam satu layar.', c: 'oklch(0.84 0.23 128)' },
              { n: '02', title: 'Klien Approve', desc: 'Klien review dan approve lewat portal terpisah. Tidak perlu email bolak-balik lagi.', c: 'oklch(0.60 0.15 220)' },
              { n: '03', title: 'Proyek Berjalan', desc: 'Satu klik mengubah quotation menjadi proyek aktif — task, timeline, invoice sudah siap.', c: 'oklch(0.62 0.17 155)' },
            ].map((step, i) => (
              <Reveal key={step.n} delay={i * 0.1}>
                <div className="bg-white p-8 h-full">
                  <div
                    className="font-display font-bold mb-5 leading-none"
                    style={{ fontSize: '3rem', color: `${step.c}`, opacity: 0.2, letterSpacing: '-0.04em' }}
                  >
                    {step.n}
                  </div>
                  <h3 className="text-base font-semibold font-display tracking-tight mb-2" style={{ color: step.c }}>
                    {step.title}
                  </h3>
                  <p className="text-sm text-af-muted leading-relaxed text-pretty">{step.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonial ── */}
      <section className="py-24">
        <Reveal className="max-w-2xl mx-auto px-5 sm:px-8 text-center">
          <blockquote
            className="font-display font-bold text-af-ink text-balance leading-snug mb-7"
            style={{ fontSize: 'clamp(1.3rem, 2.5vw, 1.8rem)', letterSpacing: '-0.02em' }}
          >
            "Kami potong waktu admin 40% di bulan pertama. Tim jadi lebih fokus ke deliverable, bukan ke spreadsheet."
          </blockquote>
          <div className="flex items-center justify-center gap-3">
            <div
              className="w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold text-sm font-display"
              style={{ borderColor: 'oklch(0.84 0.23 128)', color: 'oklch(0.42 0.15 128)', background: 'oklch(0.84 0.23 128 / 0.1)' }}
            >
              B
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold text-af-ink">Budi Santoso</div>
              <div className="text-xs text-af-muted2">Direktur, PT Maju Digital</div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── CTA ── */}
      <section id="pricing" className="py-24 border-t border-af-line2">
        <Reveal className="max-w-2xl mx-auto px-5 sm:px-8 text-center">
          <h2
            className="font-display font-bold text-af-ink text-balance mb-4"
            style={{ fontSize: 'clamp(1.8rem, 4vw, 3rem)', letterSpacing: '-0.03em' }}
          >
            Siap membawa agensi kamu ke level berikutnya?
          </h2>
          <p className="text-af-muted mb-8 text-pretty" style={{ fontSize: '1.05rem' }}>
            Setup dalam 5 menit. Tidak perlu kartu kredit. Tidak ada kontrak panjang.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/login"
              className="flex items-center gap-2 text-sm font-semibold px-6 py-3 rounded-full transition-all hover:opacity-90 active:scale-[0.98]"
              style={{ background: 'oklch(0.84 0.23 128)', color: 'black' }}
            >
              Mulai Gratis Sekarang
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="text-sm font-semibold px-6 py-3 rounded-full border border-af-line hover:border-af-surf2 text-af-muted hover:text-af-ink transition-all"
            >
              Lihat Demo →
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-af-line2 py-14">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2">
              <Link to="/" className="flex items-center gap-2 mb-3">
                <Logo size={18} />
                <span className="font-semibold text-sm text-af-ink font-display tracking-tight">AgencyFlow</span>
              </Link>
              <p className="text-sm text-af-muted2 max-w-xs leading-relaxed text-pretty">
                Sistem operasi untuk agensi digital Indonesia yang ingin tumbuh tanpa chaos.
              </p>
            </div>

            {[
              { title: 'Product', links: ['Features', 'Pricing', 'Changelog', 'Roadmap'] },
              { title: 'Company', links: ['About', 'Blog', 'Careers', 'Contact'] },
              { title: 'Legal', links: ['Privacy', 'Terms'] },
            ].map(col => (
              <div key={col.title}>
                <h4 className="text-xs font-semibold text-af-muted uppercase tracking-widest mb-4">{col.title}</h4>
                <ul className="space-y-2.5">
                  {col.links.map(link => (
                    <li key={link}>
                      <a href="#" className="text-sm text-af-muted2 hover:text-af-muted transition-colors">{link}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-af-line2 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-af-muted2">© 2026 AgencyFlow. All rights reserved.</p>
            <p className="text-xs text-af-muted2">Made with focus in Indonesia 🇮🇩</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
