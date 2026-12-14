'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog } from '@/components/ui/dialog'
import { DropdownMenu, DropdownItem, DropdownSeparator } from '@/components/ui/dropdown'
import { Label } from '@/types/database'
import { getUserLabels, createLabel, updateLabel, deleteLabel } from '@/lib/actions/board'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

interface LabelManagerProps {
  trigger?: React.ReactNode
}

export function LabelManager({ trigger }: LabelManagerProps) {
  const router = useRouter()
  const [labels, setLabels] = useState<Label[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isEditing, setIsEditing] = useState<Label | null>(null)
  const [newLabelName, setNewLabelName] = useState('')
  const [newLabelColor, setNewLabelColor] = useState('#6366f1')
  const [editLabelName, setEditLabelName] = useState('')
  const [editLabelColor, setEditLabelColor] = useState('#6366f1')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    getUserLabels().then(({ labels, error }) => {
      if (mounted && !error) {
        setLabels(labels)
      }
      if (mounted) {
        setIsLoading(false)
      }
    })
    return () => { mounted = false }
  }, [])

  const handleCreateLabel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLabelName.trim()) return

    setIsCreating(true)
    setError(null)

    const { label, error } = await createLabel(newLabelName, newLabelColor)

    if (error) {
      setError(error.message)
      setIsCreating(false)
      return
    }

    setNewLabelName('')
    setNewLabelColor('#6366f1')
    setIsCreating(false)
    await refreshLabels()
    router.refresh()
  }

  const handleUpdateLabel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isEditing || !editLabelName.trim()) return

    const { error } = await updateLabel(isEditing.id, { name: editLabelName, color: editLabelColor })

    if (error) {
      setError(error.message)
      return
    }

    setIsEditing(null)
    setEditLabelName('')
    setEditLabelColor('#6366f1')
    await refreshLabels()
    router.refresh()
  }

  const handleDeleteLabel = async (labelId: string) => {
    if (!confirm('Are you sure you want to delete this label? It will be removed from all tasks.')) return

    const { error } = await deleteLabel(labelId)

    if (error) {
      setError(error.message)
      return
    }

    await refreshLabels()
    router.refresh()
  }

  const refreshLabels = async () => {
    const { labels, error } = await getUserLabels()
    if (!error) {
      setLabels(labels)
    }
  }

  const colors = [
    '#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6',
    '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7',
    '#ec4899', '#f43f5e'
  ]

  return (
    <DropdownMenu
      trigger={trigger || (
        <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300">
          <Tag className="h-4 w-4" />
        </Button>
      )}
      align="right"
    >
      <div className="w-72">
        {/* Create Label */}
        <Dialog
          open={isCreating}
          onOpenChange={setIsCreating}
          title="Create Label"
          description="Add a new label to organize your tasks"
        >
          <form onSubmit={handleCreateLabel} className="space-y-4">
            <Input
              label="Label Name"
              value={newLabelName}
              onChange={(e) => setNewLabelName(e.target.value)}
              placeholder="e.g., Bug, Feature, Urgent"
              required
              autoFocus
              maxLength={30}
            />
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Color</label>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewLabelColor(color)}
                    className={cn(
                      'w-8 h-8 rounded-full border-2 transition-all',
                      newLabelColor === color
                        ? 'border-zinc-900 dark:border-zinc-100 scale-110 shadow-lg'
                        : 'border-transparent hover:border-zinc-400 dark:hover:border-zinc-600'
                    )}
                    style={{ backgroundColor: color }}
                    aria-label={color}
                    aria-pressed={newLabelColor === color}
                  />
                ))}
              </div>
            </div>
            {error && <p className="text-sm text-rose-500" role="alert">{error}</p>}
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsCreating(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating || !newLabelName.trim()}>
                {isCreating ? 'Creating...' : 'Create Label'}
              </Button>
            </div>
          </form>
        </Dialog>

        {/* Edit Label */}
        <Dialog
          open={!!isEditing}
          onOpenChange={(open) => !open && setIsEditing(null)}
          title="Edit Label"
          description="Update label name or color"
        >
          <form onSubmit={handleUpdateLabel} className="space-y-4">
            <Input
              label="Label Name"
              value={editLabelName}
              onChange={(e) => setEditLabelName(e.target.value)}
              placeholder="Label name"
              required
              autoFocus
              maxLength={30}
            />
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Color</label>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setEditLabelColor(color)}
                    className={cn(
                      'w-8 h-8 rounded-full border-2 transition-all',
                      editLabelColor === color
                        ? 'border-zinc-900 dark:border-zinc-100 scale-110 shadow-lg'
                        : 'border-transparent hover:border-zinc-400 dark:hover:border-zinc-600'
                    )}
                    style={{ backgroundColor: color }}
                    aria-label={color}
                    aria-pressed={editLabelColor === color}
                  />
                ))}
              </div>
            </div>
            {error && <p className="text-sm text-rose-500" role="alert">{error}</p>}
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!editLabelName.trim()}>
                Save Changes
              </Button>
            </div>
          </form>
        </Dialog>

        {/* Labels List */}
        <div className="py-1">
          {isLoading ? (
            <div className="px-4 py-4 text-center text-sm text-zinc-500 dark:text-zinc-400">Loading...</div>
          ) : labels.length === 0 ? (
            <div className="px-4 py-4 text-center text-sm text-zinc-500 dark:text-zinc-400">No labels yet</div>
          ) : (
            <div className="space-y-1 max-h-60 overflow-y-auto">
              {labels.map((label) => (
                <button
                  key={label.id}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-2.5 text-left rounded-lg transition-colors',
                    'text-zinc-700 dark:text-zinc-300',
                    'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  )}
                  onClick={() => {
                    setIsEditing(label)
                    setEditLabelName(label.name)
                    setEditLabelColor(label.color)
                  }}
                >
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: label.color }}
                  />
                  <span className="font-medium truncate flex-1">{label.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <DropdownSeparator />

        <DropdownItem
          onClick={() => setIsCreating(true)}
          icon={<Plus className="h-4 w-4" />}
        >
          New Label
        </DropdownItem>
      </div>
    </DropdownMenu>
  )
}