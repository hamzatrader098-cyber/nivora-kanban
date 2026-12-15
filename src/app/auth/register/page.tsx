'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthShell } from '@/components/auth/AuthShell'
import { ArrowRight, MailCheck, RefreshCw } from 'lucide-react'

export default function RegisterPage() {
  const router = useRouter()
  const { signUp, resendConfirmation } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [signedUp, setSignedUp] = useState(false)
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState<string | null>(null)

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error, hasSession } = await signUp(email, password, fullName)

    if (error) {
      setError(
        error.message.toLowerCase().includes('already registered')
          ? 'This email already has an account. Try signing in instead.'
          : error.message
      )
      setLoading(false)
      return
    }

    // Email confirmation is disabled → Supabase returns a session straight away.
    if (hasSession) {
      router.push('/board')
      router.refresh()
      return
    }

    setSignedUp(true)
    setLoading(false)
  }

  const handleResend = async () => {
    setResending(true)
    setResent(null)

    const { error } = await resendConfirmation(email)

    if (error) {
      setResent(
        error.message.toLowerCase().includes('rate limit') ||
          error.message.toLowerCase().includes('too many')
          ? 'Too many emails sent. Wait a few minutes and try again.'
          : error.message
      )
    } else {
      setResent('Confirmation email sent again. Check your inbox and spam folder.')
    }

    setResending(false)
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

        {resent && (
          <div className="mt-4 rounded-xl border border-zinc-200/70 bg-white/50 p-3 text-[13px] text-zinc-600 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-zinc-300">
            {resent}
          </div>
        )}

        <Button
          type="button"
          variant="secondary"
          className="mt-4 h-10 w-full"
          onClick={handleResend}
          disabled={resending}
        >
          <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
          {resending ? 'Resending…' : 'Resend confirmation email'}
        </Button>

        <p className="mt-4 text-xs leading-relaxed text-zinc-400 dark:text-zinc-500">
          Didn&apos;t get it? Check spam. Supabase&apos;s free tier limits how many emails can be sent
          per hour, so wait a few minutes before resending.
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
