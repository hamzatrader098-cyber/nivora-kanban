'use client'

import Link from 'next/link'
import { Sparkles, KanbanSquare, Tag, History, ShieldCheck } from 'lucide-react'

interface AuthShellProps {
  title: string
  subtitle: string
  children: React.ReactNode
  footer?: React.ReactNode
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-6">
      {/* ambient glows */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-fuchsia-600/20 blur-[110px]" />
      <div className="pointer-events-none absolute -right-24 top-1/3 h-[380px] w-[380px] rounded-full bg-indigo-600/20 blur-[110px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[300px] w-[300px] rounded-full bg-rose-600/10 blur-[110px]" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[28px] glass-panel lg:grid-cols-[1.05fr_1fr]">
        {/* Brand panel */}
        <aside className="relative hidden flex-col justify-between border-r border-zinc-200/50 p-10 lg:flex dark:border-white/[0.06]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-[0_12px_30px_-10px_rgba(139,92,246,0.9)]">
                <Sparkles className="h-5 w-5 text-white" />
              </span>
              <span className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-white">
                NIVORA
              </span>
            </Link>

            <h2 className="mt-12 text-3xl font-semibold leading-[1.15] tracking-tight text-zinc-900 dark:text-white">
              Your work,
              <br />
              beautifully
              <span className="bg-gradient-to-r from-violet-500 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                {' '}
                organized.
              </span>
            </h2>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              A calm, glass-clear Kanban workspace. Five columns, custom labels, and a full activity
              trail — nothing you don&apos;t need.
            </p>

            <ul className="mt-9 space-y-3.5">
              {[
                { icon: KanbanSquare, text: 'Five renameable columns + drag & drop' },
                { icon: Tag, text: 'Custom color-coded labels' },
                { icon: History, text: 'Complete activity history' },
                { icon: ShieldCheck, text: 'Private board, row-level security' },
              ].map((item) => (
                <li key={item.text} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-500/20 bg-violet-500/10 text-violet-500 dark:text-violet-300">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <span className="text-[13px] text-zinc-600 dark:text-zinc-300">{item.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-10 flex items-center gap-3 rounded-2xl border border-zinc-200/60 bg-white/50 p-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
            <div className="flex -space-x-2">
              {[
                'from-violet-500 to-indigo-500',
                'from-rose-500 to-orange-400',
                'from-emerald-500 to-teal-400',
                'from-sky-500 to-blue-500',
              ].map((gradient, index) => (
                <span
                  key={gradient}
                  className={`h-7 w-7 rounded-full bg-gradient-to-br ${gradient} ring-2 ring-white dark:ring-[#0d0a12]`}
                  style={{ zIndex: 10 - index }}
                />
              ))}
            </div>
            <p className="text-[11.5px] leading-tight text-zinc-500 dark:text-zinc-400">
              Built for people who like their mind as tidy as their board.
            </p>
          </div>
        </aside>

        {/* Form panel */}
        <section className="p-6 sm:p-9 lg:p-10">
          <Link href="/" className="mb-8 flex items-center gap-2 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600">
              <Sparkles className="h-4.5 w-4.5 text-white" />
            </span>
            <span className="text-base font-semibold tracking-tight text-zinc-900 dark:text-white">
              NIVORA
            </span>
          </Link>

          <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-zinc-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>

          <div className="mt-7">{children}</div>

          {footer ? (
            <div className="mt-6 text-center text-[13px] text-zinc-500 dark:text-zinc-400">
              {footer}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}

export function GoogleButton({
  onClick,
  disabled,
  label = 'Continue with Google',
}: {
  onClick: () => void
  disabled?: boolean
  label?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-200/80 bg-white text-sm font-medium text-zinc-800 transition-all duration-200 hover:bg-zinc-50 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-100 dark:hover:bg-white/[0.1]"
    >
      <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        />
      </svg>
      {label}
    </button>
  )
}

export function AuthDivider({ label = 'or continue with email' }: { label?: string }) {
  return (
    <div className="my-5 flex items-center gap-3">
      <div className="h-px flex-1 bg-zinc-200/70 dark:bg-white/[0.07]" />
      <span className="text-[11px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
        {label}
      </span>
      <div className="h-px flex-1 bg-zinc-200/70 dark:bg-white/[0.07]" />
    </div>
  )
}
