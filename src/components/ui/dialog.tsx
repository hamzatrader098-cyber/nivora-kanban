'use client'

import { Fragment, ReactNode, useRef, useEffect } from 'react'
import { X } from 'lucide-react'
import { Button } from './button'

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
  title?: string
  description?: string
}

export function Dialog({ open, onOpenChange, children, title, description }: DialogProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onOpenChange(false)
      }
    }

    if (open) {
      document.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [open, onOpenChange])

  if (!open) return null

  return (
    <Fragment>
      <div
        ref={overlayRef}
        className="fixed inset-0 bg-black/60 dark:bg-black/70 backdrop-blur-md z-50 animate-fade-in"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div
        ref={contentRef}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'dialog-title' : undefined}
        aria-describedby={description ? 'dialog-description' : undefined}
      >
        <div
          className="w-full max-w-lg rounded-3xl overflow-hidden border border-white/10
            bg-white/95 dark:bg-[#120e1a]/95 backdrop-blur-3xl
            shadow-[0_40px_100px_-24px_rgba(0,0,0,0.6)]"
        >
          {(title || description) && (
            <div className="px-6 py-5 border-b border-zinc-200/60 dark:border-white/[0.06] flex items-start justify-between gap-4">
              <div>
                {title && (
                  <h2 id="dialog-title" className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-white">
                    {title}
                  </h2>
                )}
                {description && (
                  <p id="dialog-description" className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    {description}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="shrink-0 -mr-1 -mt-1"
                aria-label="Close dialog"
              >
                <X className="h-4.5 w-4.5" />
              </Button>
            </div>
          )}
          <div className="p-6 max-h-[75vh] overflow-y-auto scroll-thin">{children}</div>
        </div>
      </div>
    </Fragment>
  )
}

interface DialogTriggerProps {
  children: ReactNode
  onOpenChange: (open: boolean) => void
}

export function DialogTrigger({ children, onOpenChange }: DialogTriggerProps) {
  return <>{children}</>
}
