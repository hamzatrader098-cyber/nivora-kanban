'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutGrid,
  Tag,
  History,
  User,
  LogOut,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { Avatar } from '@/components/ui/avatar'
import { cn, initials } from '@/lib/utils'

interface BoardSidebarProps {
  onOpenLabels: () => void
  onOpenActivity: () => void
  taskCount: number
}

export function BoardSidebar({ onOpenLabels, onOpenActivity, taskCount }: BoardSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, signOut } = useAuth()

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth/login')
  }

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0] || 'Guest'

  const navItems = [
    { label: 'Board', icon: LayoutGrid, href: '/board', active: pathname === '/board' },
  ]

  return (
    <aside
      className="hidden lg:flex w-[248px] shrink-0 flex-col rounded-3xl glass-panel p-4"
      aria-label="Workspace navigation"
    >
      {/* Brand */}
      <Link href="/board" className="flex items-center gap-2.5 px-2 py-2 mb-6">
        <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-[0_10px_25px_-10px_rgba(139,92,246,0.9)]">
          <Sparkles className="h-4.5 w-4.5 text-white" />
        </span>
        <span className="text-[17px] font-semibold tracking-tight text-zinc-900 dark:text-white">
          NIVORA
        </span>
      </Link>

      {/* Nav */}
      <nav className="flex flex-col gap-1">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400 dark:text-zinc-500">
          Workspace
        </p>

        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={cn(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
              item.active
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-white/[0.08] dark:text-white'
                : 'text-zinc-500 hover:bg-zinc-900/[0.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white'
            )}
          >
            <item.icon className="h-[18px] w-[18px]" />
            <span className="flex-1">Board</span>
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                item.active
                  ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                  : 'bg-zinc-900/[0.06] text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400'
              )}
            >
              {taskCount}
            </span>
          </Link>
        ))}

        <button
          type="button"
          onClick={onOpenLabels}
          className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-500 transition-all duration-200 hover:bg-zinc-900/[0.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
        >
          <Tag className="h-[18px] w-[18px]" />
          Labels
        </button>

        <button
          type="button"
          onClick={onOpenActivity}
          className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-500 transition-all duration-200 hover:bg-zinc-900/[0.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
        >
          <History className="h-[18px] w-[18px]" />
          Activity
        </button>

        <Link
          href="/profile"
          className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-500 transition-all duration-200 hover:bg-zinc-900/[0.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
        >
          <User className="h-[18px] w-[18px]" />
          Profile
        </Link>
      </nav>

      <div className="mt-auto">
        {/* Mini stat card */}
        <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/[0.12] to-indigo-500/[0.06] p-4 mb-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-violet-600/80 dark:text-violet-300/80">
            Workspace
          </p>
          <p className="mt-1 text-sm font-medium text-zinc-800 dark:text-zinc-100">
            Focus mode
          </p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Keeping your board tidy keeps your head clear.
          </p>
        </div>

        {/* User */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-zinc-200/60 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.03] p-2.5">
          <Avatar
            src={user?.user_metadata?.avatar_url}
            alt={displayName}
            fallback={initials(displayName)}
            size="sm"
            className="ring-white/40 dark:ring-white/10"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-zinc-800 dark:text-zinc-100">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-zinc-400 dark:text-zinc-500">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-500/10 hover:text-rose-500"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}
