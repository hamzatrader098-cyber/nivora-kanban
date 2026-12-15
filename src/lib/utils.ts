import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatShortDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function timeAgo(dateString: string): string {
  const date = new Date(dateString).getTime()
  const diff = Date.now() - date
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) return 'just now'
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`
  if (diff < day) return `${Math.floor(diff / hour)}h ago`
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`
  return formatShortDate(dateString)
}

export function getPriorityColor(priority: 'low' | 'medium' | 'high'): string {
  switch (priority) {
    case 'low':
      return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/25 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/20'
    case 'high':
      return 'bg-rose-500/10 text-rose-600 border-rose-500/25 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/20'
    case 'medium':
    default:
      return 'bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/20'
  }
}

export function getPriorityDot(priority: 'low' | 'medium' | 'high'): string {
  switch (priority) {
    case 'low':
      return 'bg-emerald-500'
    case 'high':
      return 'bg-rose-500'
    case 'medium':
    default:
      return 'bg-amber-500'
  }
}

export function initials(name?: string | null): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
