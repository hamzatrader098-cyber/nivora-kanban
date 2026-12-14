'use client'

import { useEffect, useRef, useState, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { Button } from './button'

interface DropdownMenuProps {
  children: ReactNode
  trigger: ReactNode | ((props: { open: boolean; onClick: () => void }) => ReactNode)
  align?: 'left' | 'right'
}

export function DropdownMenu({ children, trigger, align = 'right' }: DropdownMenuProps) {
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const triggerButtonRef = useRef<HTMLButtonElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ top: number; left?: number; right?: number }>({ top: 0 })

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        if (triggerButtonRef.current && !triggerButtonRef.current.contains(e.target as Node)) {
          setOpen(false)
        }
      }
    }

    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
      // Calculate position when opening
      if (triggerButtonRef.current) {
        const rect = triggerButtonRef.current.getBoundingClientRect()
        setPosition({
          top: rect.bottom + window.scrollY + 8,
          left: align === 'left' ? rect.left + window.scrollX : undefined,
          right: align === 'right' ? window.innerWidth - rect.right : undefined,
        })
      }
    }

    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open, align])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }

    if (open) {
      document.addEventListener('keydown', handleKeyDown)
    }

    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  const dropdownContent = open ? (
    <div
      ref={dropdownRef}
      className={cn(
        'fixed z-50 min-w-[180px] bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/50 dark:border-zinc-700/50 shadow-lg',
        'animate-fade-in py-1'
      )}
      role="menu"
      style={{
        top: position.top,
        left: position.left,
        right: position.right,
      }}
    >
      {children}
    </div>
  ) : null

  const triggerElement = typeof trigger === 'function' 
    ? trigger({ open, onClick: () => setOpen(!open) })
    : (
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(!open)}
        aria-haspopup="true"
        aria-expanded={open}
        ref={triggerButtonRef}
      >
        {trigger}
      </Button>
    )

  return (
    <div className="relative inline-block" ref={containerRef}>
      <span ref={triggerButtonRef}>{triggerElement}</span>
      {dropdownContent && createPortal(dropdownContent, document.body)}
    </div>
  )
}

interface DropdownItemProps {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  danger?: boolean
  icon?: ReactNode
}

export function DropdownItem({ children, onClick, disabled, danger, icon }: DropdownItemProps) {
  return (
    <button
      onClick={() => !disabled && onClick?.()}
      disabled={disabled}
      className={cn(
        'w-full px-4 py-2.5 text-left text-sm flex items-center gap-2',
        'text-zinc-700 dark:text-zinc-300',
        'hover:bg-zinc-100 dark:hover:bg-zinc-800',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        'transition-colors duration-150',
        danger && 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20',
        icon && 'pl-10'
      )}
      role="menuitem"
      aria-disabled={disabled}
    >
      {icon && <span className="absolute left-3">{icon}</span>}
      {children}
    </button>
  )
}

interface DropdownSeparatorProps {
  className?: string
}

export function DropdownSeparator({ className }: DropdownSeparatorProps) {
  return <div className={cn('h-px bg-zinc-200 dark:bg-zinc-700 my-1', className)} role="separator" />
}