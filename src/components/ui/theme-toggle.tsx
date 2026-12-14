'use client'

import { Moon, Sun, Monitor } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from './button'
import { DropdownMenu, DropdownItem } from './dropdown'

export function ThemeToggle() {
  const { setTheme } = useTheme()

  return (
    <DropdownMenu
      trigger={<Button variant="ghost" size="icon" aria-label="Toggle theme"><Sun className="h-5 w-5" /></Button>}
      align="right"
    >
      <DropdownItem
        onClick={() => setTheme('light')}
        icon={<Sun className="h-4 w-4" />}
      >
        Light
      </DropdownItem>
      <DropdownItem
        onClick={() => setTheme('dark')}
        icon={<Moon className="h-4 w-4" />}
      >
        Dark
      </DropdownItem>
      <DropdownItem
        onClick={() => setTheme('system')}
        icon={<Monitor className="h-4 w-4" />}
      >
        System
      </DropdownItem>
    </DropdownMenu>
  )
}