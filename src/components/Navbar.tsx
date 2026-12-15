'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LayoutGrid, User, LogOut, Sparkles } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { DropdownMenu, DropdownItem, DropdownSeparator } from '@/components/ui/dropdown'
import { initials } from '@/lib/utils'

export function Navbar() {
  const router = useRouter()
  const { user, signOut } = useAuth()

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth/login')
  }

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0] || 'User'

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/50 bg-white/50 backdrop-blur-2xl dark:border-white/[0.06] dark:bg-[#0a0710]/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/board" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-[0_10px_25px_-10px_rgba(139,92,246,0.9)]">
            <Sparkles className="h-4.5 w-4.5 text-white" />
          </span>
          <span className="text-[17px] font-semibold tracking-tight text-zinc-900 dark:text-white">
            NIVORA
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />

          {user ? (
            <DropdownMenu
              align="right"
              trigger={
                <button className="flex items-center gap-2 rounded-xl p-1 pr-2 text-sm transition-colors hover:bg-zinc-900/5 focus:outline-none dark:hover:bg-white/[0.06]">
                  <Avatar
                    src={user.user_metadata?.avatar_url}
                    alt={displayName}
                    fallback={initials(displayName)}
                    size="sm"
                    className="ring-white/40 dark:ring-white/10"
                  />
                  <span className="hidden font-medium text-zinc-700 md:inline-block dark:text-zinc-200">
                    {displayName}
                  </span>
                </button>
              }
            >
              <div className="border-b border-zinc-200/50 px-4 py-2.5 dark:border-white/[0.06]">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {user.user_metadata?.full_name || displayName}
                </p>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{user.email}</p>
              </div>
              <DropdownItem onClick={() => router.push('/board')} icon={<LayoutGrid className="h-4 w-4" />}>
                Back to board
              </DropdownItem>
              <DropdownItem onClick={() => router.push('/profile')} icon={<User className="h-4 w-4" />}>
                Profile settings
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem onClick={handleSignOut} danger icon={<LogOut className="h-4 w-4" />}>
                Sign out
              </DropdownItem>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/auth/login">
                <Button variant="ghost">Sign in</Button>
              </Link>
              <Link href="/auth/register">
                <Button>Get started</Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
