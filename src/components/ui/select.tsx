'use client'

import { SelectHTMLAttributes, forwardRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, id, options, ...props }, ref) => {
    const selectId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              'w-full h-11 px-3.5 pr-10 rounded-xl text-sm appearance-none transition-all duration-200',
              'bg-white/60 dark:bg-white/[0.04]',
              'text-zinc-900 dark:text-zinc-100',
              'border border-zinc-200/80 dark:border-white/[0.08]',
              'hover:border-zinc-300 dark:hover:border-white/[0.14]',
              'focus:outline-none focus:border-violet-400/70 focus:ring-4 focus:ring-violet-500/10',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              error && 'border-rose-500/60 focus:border-rose-500 focus:ring-rose-500/10',
              className
            )}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? `${selectId}-error` : undefined}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value} className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
        </div>
        {error && (
          <p id={`${selectId}-error`} className="mt-1.5 text-xs text-rose-500" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  }
)

Select.displayName = 'Select'
