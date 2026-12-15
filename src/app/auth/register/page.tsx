'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthShell, GoogleButton, AuthDivider } from '@/components/auth/AuthShell'
import { ArrowRight, MailCheck } from 'lucide-react'

export default function RegisterPage() {
  const { signUp, signInWithOAuth } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [signedUp, setSignedUp] = useState(false)

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await signUp(email, password, fullName)

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    setSignedUp(true)
    setLoading(false)
  }

  const handleGoogleLogin = async () => {
    setLoading(true)
    setError(null)

    const { error } = await signInWithOAuth('google')

    if (error) {
      setError(
        error.message.includes('provider is not enabled')
          ? 'Google sign-in is not enabled yet. Turn it on in Supabase → Authentication → Providers → Google.'
          : error.message
      )
      setLoading(false)
    }
  }

  if (signedUp) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle="One quick confirmation and your board is ready."
        footer={
          <>
            Already confirmed?{' '}
            <Link href="/auth/login" className="font-medium text-violet-500 hover:underline">
              Sign in
            </Link>
          </>
        }
      >
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5">
          <MailCheck className="h-6 w-6 text-emerald-500 dark:text-emerald-300" />
          <p className="mt-3 text-sm leading-relaxed text-emerald-700 dark:text-emerald-200">
            We sent a verification link to <span className="font-semibold">{email}</span>. Click it to
            activate your NIVORA workspace.
          </p>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-zinc-400 dark:text-zinc-500">
          Didn&apos;t get it? Check spam, or wait a minute and try signing in — Supabase limits how
          many emails can be sent per hour on the free tier.
        </p>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Create your workspace"
      subtitle="A private board, five columns, zero clutter."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/auth/login" className="font-medium text-violet-500 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <GoogleButton onClick={handleGoogleLogin} disabled={loading} label="Sign up with Google" />

      <AuthDivider label="or sign up with email" />

      <form onSubmit={handleRegister} className="space-y-4">
        <Input
          label="Full name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Muhammad Hamza"
          autoComplete="name"
          required
        />
        <Input
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          autoComplete="new-password"
          minLength={6}
          required
        />

        {error && (
          <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-[13px] text-rose-500 dark:text-rose-300">
            {error}
          </div>
        )}

        <Button type="submit" className="mt-1 h-11 w-full" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-zinc-400 dark:text-zinc-500">
        By continuing you agree to keep your board tidy. That&apos;s the only rule.
      </p>
    </AuthShell>
  )
}
