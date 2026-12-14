'use client'

import { ImgHTMLAttributes, forwardRef, useState } from 'react'
import { cn } from '@/lib/utils'

export interface AvatarProps extends ImgHTMLAttributes<HTMLImageElement> {
  alt?: string
  fallback?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

const sizes = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
}

export const Avatar = forwardRef<HTMLImageElement, AvatarProps>(
  ({ className, alt, fallback, size = 'md', src, onError, ...props }, ref) => {
    const [showFallback, setShowFallback] = useState(false)

    const handleError = (e: React.SyntheticEvent<HTMLImageElement>) => {
      setShowFallback(true)
      onError?.(e)
    }

    if (showFallback || !src) {
      return (
        <div
          ref={ref}
          className={cn(
            'rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
            'font-medium flex items-center justify-center overflow-hidden ring-2 ring-zinc-200 dark:ring-zinc-700',
            sizes[size],
            className
          )}
          aria-label={alt || fallback || 'Avatar'}
        >
          {fallback || alt?.charAt(0).toUpperCase() || '?'}
        </div>
      )
    }

    return (
      <img
        ref={ref}
        src={src}
        alt={alt || ''}
        onError={handleError}
        width={64}
        height={64}
        className={cn('rounded-full object-cover ring-2 ring-zinc-200 dark:ring-zinc-700', sizes[size], className)}
        {...props}
      />
    )
  }
)

Avatar.displayName = 'Avatar'