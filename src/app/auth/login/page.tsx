'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthShell } from '@/components/auth/AuthShell'
import { ArrowRight, LogIn, UserPlus, MailCheck, RefreshCw } from 'lucide-react'

type AuthMode = 'login' | 'signup'

export default function LoginPage() {
  const router = useRouter()
  const { signIn, signUp, resendConfirmation } = useAuth()

  const [authMode, setAuthMode] = useState<AuthMode>('login')

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendNote, setResendNote] = useState<string | null>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const resetFeedback = () => {
    setError(null)
    setResendNote(null)
  }

  const switchMode = (mode: AuthMode) => {
    setAuthMode(mode)
    resetFeedback()
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await signIn(email, password)

    if (error) {
      const text = error.message.toLowerCase()
      setError(
        text.includes('email not confirmed')
          ? 'This email is not confirmed yet. Check your inbox for the activation link.'
          : text.includes('invalid login credentials')
            ? 'Wrong email or password. Try again.'
            : error.message
      )
      setLoading(false)
      return
    }

    router.push('/board')
    router.refresh()
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error, hasSession } = await signUp(email, password, fullName)

    if (error) {
      const text = error.message.toLowerCase()
      setError(
        text.includes('already registered') || text.includes('already exists')
          ? 'This email already has an account. Switch to Login and sign in.'
          : error.message
      )
      setLoading(false)
      return
    }

    // Email confirmation disabled → session comes back right away.
    if (hasSession) {
      router.push('/board')
      router.refresh()
      return
    }

    setAwaitingConfirmation(true)
    setLoading(false)
  }

  const handleResend = async () => {
    setResending(true)
    setResendNote(null)

    const { error } = await resendConfirmation(email)

    if (error) {
      const text = error.message.toLowerCase()
      setResendNote(
        text.includes('rate limit') || text.includes('too many')
          ? 'Too many emails sent. Wait a few minutes and try again.'
          : error.message
      )
    } else {
      setResendNote('Confirmation email sent. Check your inbox and spam folder.')
    }

    setResending(false)
  }

  if (awaitingConfirmation) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle="One quick confirmation and your board is ready."
      >
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5">
          <MailCheck className="h-6 w-6 text-emerald-500 dark:text-emerald-300" />
          <p className="mt-3 text-sm leading-relaxed text-emerald-700 dark:text-emerald-200">
            We sent a verification link to <span className="font-semibold">{email}</span>. Click it to
            activate your NIVORA workspace.
          </p>
        </div>

        {resendNote && (
          <div className="mt-4 rounded-xl border border-zinc-200/70 bg-white/50 p-3 text-[13px] text-zinc-600 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-zinc-300">
            {resendNote}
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

        <button
          type="button"
          onClick={() => {
            setAwaitingConfirmation(false)
            switchMode('login')
          }}
          className="mt-5 w-full text-center text-[13px] font-medium text-violet-500 hover:underline"
        >
          Back to sign in
        </button>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={authMode === 'login' ? 'Welcome back' : 'Create your workspace'}
      subtitle={
        authMode === 'login'
          ? 'Sign in to pick up exactly where you left off.'
          : 'A private board, five columns, zero clutter.'
      }
    >
      {/* Login / Sign up switch */}
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-2xl border border-zinc-200/70 bg-white/50 p-1 dark:border-white/[0.06] dark:bg-white/[0.03]">
        {[
          { key: 'login' as const, label: 'Login', icon: LogIn },
          { key: 'signup' as const, label: 'Create account', icon: UserPlus },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => switchMode(tab.key)}
            aria-pressed={authMode === tab.key}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[13px] font-medium transition-all duration-200 ${
              authMode === tab.key
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-white/[0.1] dark:text-white'
                : 'text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200'
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-[13px] text-rose-500 dark:text-rose-300">
          {error}
        </div>
      )}

      {authMode === 'login' ? (
        <form onSubmit={handleLogin} className="space-y-4">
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
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
          <Button type="submit" className="mt-1 h-11 w-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      ) : (
        <form onSubmit={handleSignup} className="space-y-4">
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

          <Button type="submit" className="mt-1 h-11 w-full" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
