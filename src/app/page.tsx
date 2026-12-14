'use client'

import { redirect } from 'next/navigation'
import { useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'

export default function HomePage() {
  const { user, loading } = useAuth()

  useEffect(() => {
    if (!loading) {
      redirect(user ? '/board' : '/auth/login')
    }
  }, [user, loading])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent" />
    </div>
  )
}