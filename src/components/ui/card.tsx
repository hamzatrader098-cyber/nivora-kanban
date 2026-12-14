'use client'

import { HTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'glass' | 'elevated'
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', children, ...props }, ref) => {
    const variants = {
      default: 'bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border border-zinc-200/50 dark:border-zinc-700/50 shadow-sm',
      glass: 'bg-white/40 dark:bg-zinc-900/40 backdrop-blur-2xl border border-zinc-200/30 dark:border-zinc-700/30 shadow-lg',
      elevated: 'bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-700/50 shadow-xl shadow-zinc-900/10 dark:shadow-black/30',
    }

    return (
      <div
        ref={ref}
        className={cn('rounded-2xl transition-all duration-300', variants[variant], className)}
        {...props}
      >
        {children}
      </div>
    )
  }
)

Card.displayName = 'Card'

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cn('px-6 py-4 border-b border-zinc-200/50 dark:border-zinc-700/50', className)} {...props}>
      {children}
    </div>
  )
)

CardHeader.displayName = 'CardHeader'

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cn('px-6 py-4', className)} {...props}>
      {children}
    </div>
  )
)

CardContent.displayName = 'CardContent'

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cn('px-6 py-4 border-t border-zinc-200/50 dark:border-zinc-700/50', className)} {...props}>
      {children}
    </div>
  )
)

CardFooter.displayName = 'CardFooter'