'use client'


import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LayoutDashboard, User, LogOut } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { DropdownMenu, DropdownItem, DropdownSeparator } from '@/components/ui/dropdown'

export function Navbar() {
  const router = useRouter()
  const { user, signOut } = useAuth()

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth/login')
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/50 dark:border-zinc-700/50 bg-white/60 dark:bg-zinc-950/60 backdrop-blur-2xl">
      <div className="flex h-16 items-center justify-between px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-xl text-indigo-600 dark:text-indigo-400">
          <LayoutDashboard className="h-6 w-6" />
          <span>NIVORA</span>
        </Link>

        {/* User actions */}
        <div className="flex items-center gap-4">
          <ThemeToggle />

          {user ? (
            <DropdownMenu
              trigger={
                <button className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 focus:outline-none">
                  <Avatar
                    alt={user.user_metadata?.full_name || user.email || 'User'}
                    fallback={user.email?.charAt(0).toUpperCase()}
                    size="sm"
                  />
                  <span className="font-medium hidden md:inline-block">
                    {user.user_metadata?.full_name || user.email?.split('@')[0]}
                  </span>
                </button>
              }
              align="right"
            >
              <div className="px-4 py-2 border-b border-zinc-200/50 dark:border-zinc-700/50">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {user.user_metadata?.full_name || 'User'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {user.email}
                </p>
              </div>
              <DropdownItem
                onClick={() => router.push('/profile')}
                icon={<User className="h-4 w-4" />}
              >
                Profile Settings
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem
                onClick={handleSignOut}
                danger
                icon={<LogOut className="h-4 w-4" />}
              >
                Sign Out
              </DropdownItem>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/auth/login">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link href="/auth/register">
                <Button>Get Started</Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}