'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar } from '@/components/ui/avatar'
import { ArrowLeft, User, Lock, LogOut } from 'lucide-react'
import { initials } from '@/lib/utils'

export default function ProfilePage() {
  const { user, updateProfile, updatePassword, signOut } = useAuth()
  const router = useRouter()
  const [fullName, setFullName] = useState(user?.user_metadata?.full_name || '')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0] || 'User'

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    const { error } = await updateProfile(fullName)
    if (error) {
      setMessage({ type: 'error', text: error.message })
    } else {
      setMessage({ type: 'success', text: 'Profile updated successfully' })
    }
    setLoading(false)
  }

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    const { error } = await updatePassword(newPassword)
    if (error) {
      setMessage({ type: 'error', text: error.message })
    } else {
      setMessage({ type: 'success', text: 'Password updated successfully' })
      setNewPassword('')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
        <Link
          href="/board"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to board
        </Link>

        <div className="mb-8 flex items-center gap-4">
          <Avatar
            src={user?.user_metadata?.avatar_url}
            alt={displayName}
            fallback={initials(displayName)}
            size="xl"
            className="ring-violet-400/30 ring-4"
          />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
              {displayName}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">{user?.email}</p>
          </div>
        </div>

        {message && (
          <div
            className={`mb-6 rounded-xl border p-3.5 text-sm ${
              message.type === 'success'
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-rose-500/25 bg-rose-500/10 text-rose-500 dark:text-rose-300'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="space-y-4">
          <section className="rounded-2xl glass-card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-zinc-800 dark:text-zinc-100">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-500/20 bg-violet-500/10 text-violet-500 dark:text-violet-300">
                <User className="h-4 w-4" />
              </span>
              Account information
            </h2>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <Input label="Email" value={user?.email || ''} disabled />
              <Input
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <Button type="submit" disabled={loading}>
                Update profile
              </Button>
            </form>
          </section>

          <section className="rounded-2xl glass-card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-zinc-800 dark:text-zinc-100">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/20 bg-sky-500/10 text-sky-500 dark:text-sky-300">
                <Lock className="h-4 w-4" />
              </span>
              Security
            </h2>
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <Input
                label="New password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                minLength={6}
              />
              <Button type="submit" disabled={loading || !newPassword}>
                Change password
              </Button>
            </form>
          </section>

          <div className="flex justify-end pt-2">
            <Button
              variant="outline"
              className="text-rose-500 dark:text-rose-300"
              onClick={async () => {
                await signOut()
                router.push('/auth/login')
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
