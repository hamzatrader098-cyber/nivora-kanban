'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthShell, GoogleButton, AuthDivider } from '@/components/auth/AuthShell'
import { Mail, ArrowRight, KeyRound } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const { signIn, signInWithOAuth, signInWithOtp } = useAuth()

  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [otpSent, setOtpSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await signIn(email, password)

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    router.push('/board')
    router.refresh()
  }

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await signInWithOtp(email)

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    setOtpSent(true)
    setMessage('Magic link sent. Check your inbox to finish signing in.')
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

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to pick up exactly where you left off."
      footer={
        <>
          New to NIVORA?{' '}
          <Link href="/auth/register" className="font-medium text-violet-500 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <GoogleButton onClick={handleGoogleLogin} disabled={loading} />

      <AuthDivider />

      {/* Mode switch */}
      <div className="mb-5 flex rounded-xl border border-zinc-200/70 bg-white/50 p-1 dark:border-white/[0.06] dark:bg-white/[0.03]">
        {[
          { key: 'password' as const, label: 'Password', icon: KeyRound },
          { key: 'otp' as const, label: 'Magic link', icon: Mail },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setMode(tab.key)
              setError(null)
              setMessage(null)
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-all ${
              mode === tab.key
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

      {message && (
        <div className="mb-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-[13px] text-emerald-600 dark:text-emerald-300">
          {message}
        </div>
      )}

      {mode === 'password' ? (
        <form onSubmit={handlePasswordLogin} className="space-y-4">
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
        <form onSubmit={handleSendOtp} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
            disabled={otpSent}
          />
          <Button type="submit" className="mt-1 h-11 w-full" disabled={loading || otpSent}>
            {loading ? 'Sending…' : otpSent ? 'Link sent' : 'Send magic link'}
            <Mail className="h-4 w-4" />
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
