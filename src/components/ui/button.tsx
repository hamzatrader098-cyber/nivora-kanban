'use client'

import { ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
  size?: 'sm' | 'md' | 'lg' | 'icon'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', disabled, children, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center gap-2 font-medium tracking-tight transition-all duration-200 ' +
      'focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:ring-offset-2 ' +
      'focus-visible:ring-offset-transparent disabled:opacity-50 disabled:cursor-not-allowed rounded-xl'

    const variants = {
      primary:
        'bg-gradient-to-b from-violet-500 to-indigo-600 text-white shadow-[0_10px_30px_-12px_rgba(99,102,241,0.9)] ' +
        'hover:from-violet-400 hover:to-indigo-500 active:translate-y-px',
      secondary:
        'bg-white/70 text-zinc-900 border border-zinc-200/70 hover:bg-white ' +
        'dark:bg-white/5 dark:text-zinc-100 dark:border-white/10 dark:hover:bg-white/10',
      ghost:
        'text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-900 ' +
        'dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white',
      danger:
        'bg-rose-500/90 text-white hover:bg-rose-500 shadow-[0_10px_30px_-14px_rgba(244,63,94,0.9)]',
      outline:
        'border border-zinc-300/80 text-zinc-800 hover:bg-zinc-900/5 ' +
        'dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/[0.06]',
    }

    const sizes = {
      sm: 'h-8 px-3 text-xs',
      md: 'h-10 px-4 text-sm',
      lg: 'h-11 px-5 text-sm',
      icon: 'h-9 w-9 p-0',
    }

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled}
        {...props}
      >
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
