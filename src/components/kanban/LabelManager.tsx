'use client'

import { useState, useEffect } from 'react'
import { Plus, Trash2, Pencil, Check, X, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/types/database'
import { getUserLabels, createLabel, updateLabel, deleteLabel } from '@/lib/actions/board'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

interface LabelManagerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7',
  '#ec4899', '#f43f5e',
]

export function LabelManager({ open, onOpenChange }: LabelManagerProps) {
  const router = useRouter()
  const [labels, setLabels] = useState<Label[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState('#8b5cf6')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('#8b5cf6')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refreshLabels = async () => {
    const { labels, error } = await getUserLabels()
    if (!error) setLabels(labels)
    setIsLoading(false)
  }

  useEffect(() => {
    let mounted = true
    getUserLabels().then(({ labels, error }) => {
      if (mounted && !error) setLabels(labels)
      if (mounted) setIsLoading(false)
    })
    return () => {
      mounted = false
    }
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return

    setBusy(true)
    setError(null)

    const { error } = await createLabel(newName.trim(), newColor)

    if (error) {
      setError(error.message)
      setBusy(false)
      return
    }

    setNewName('')
    await refreshLabels()
    setBusy(false)
    router.refresh()
  }

  const startEdit = (label: Label) => {
    setEditingId(label.id)
    setEditName(label.name)
    setEditColor(label.color)
    setError(null)
  }

  const handleUpdate = async () => {
    if (!editingId || !editName.trim()) return

    setBusy(true)
    setError(null)

    const { error } = await updateLabel(editingId, { name: editName.trim(), color: editColor })

    if (error) {
      setError(error.message)
      setBusy(false)
      return
    }

    setEditingId(null)
    await refreshLabels()
    setBusy(false)
    router.refresh()
  }

  const handleDelete = async (labelId: string) => {
    if (!confirm('Delete this label? It will be removed from every task.')) return

    const { error } = await deleteLabel(labelId)
    if (error) {
      setError(error.message)
      return
    }

    await refreshLabels()
    router.refresh()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Labels"
      description="Create your own color-coded labels and attach them to any task."
    >
      <div className="space-y-5">
        {/* Create */}
        <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-zinc-200/70 bg-white/50 p-4 dark:border-white/[0.06] dark:bg-white/[0.03]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            <Tag className="h-3.5 w-3.5" />
            New label
          </div>
          <div className="flex gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Bug, Design, Urgent"
              maxLength={30}
            />
            <Button type="submit" disabled={busy || !newName.trim()} className="shrink-0">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <ColorSwatches value={newColor} onChange={setNewColor} />
        </form>

        {error && <p className="text-sm text-rose-500 role-alert">{error}</p>}

        {/* List */}
        <div className="space-y-2">
          {isLoading ? (
            <p className="py-6 text-center text-sm text-zinc-400 dark:text-zinc-500">Loading labels…</p>
          ) : labels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300/70 px-4 py-8 text-center dark:border-white/10">
              <Tag className="mx-auto mb-2 h-5 w-5 text-zinc-300 dark:text-zinc-600" />
              <p className="text-sm text-zinc-400 dark:text-zinc-500">
                No labels yet. Create your first one above.
              </p>
            </div>
          ) : (
            labels.map((label) => {
              const isEditing = editingId === label.id

              if (isEditing) {
                return (
                  <div
                    key={label.id}
                    className="space-y-3 rounded-2xl border border-violet-400/40 bg-violet-500/[0.08] p-3"
                  >
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={30}
                      autoFocus
                    />
                    <ColorSwatches value={editColor} onChange={setEditColor} />
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                      <Button size="sm" onClick={handleUpdate} disabled={busy || !editName.trim()}>
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </Button>
                    </div>
                  </div>
                )
              }

              return (
                <div
                  key={label.id}
                  className="group flex items-center gap-3 rounded-xl border border-zinc-200/70 bg-white/55 px-3 py-2.5 dark:border-white/[0.06] dark:bg-white/[0.03]"
                >
                  <span
                    className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                    style={{ backgroundColor: label.color, boxShadow: `0 0 10px ${label.color}66` }}
                  />
                  <span className="flex-1 truncate text-sm font-medium text-zinc-800 dark:text-zinc-100">
                    {label.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(label)}
                    className="rounded-lg p-1.5 text-zinc-400 opacity-0 transition-all hover:bg-zinc-900/5 hover:text-zinc-700 group-hover:opacity-100 dark:hover:bg-white/10 dark:hover:text-zinc-100"
                    aria-label={`Edit ${label.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(label.id)}
                    className="rounded-lg p-1.5 text-zinc-400 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100"
                    aria-label={`Delete ${label.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </Dialog>
  )
}

function ColorSwatches({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onChange(color)}
          className={cn(
            'h-6 w-6 rounded-full transition-all',
            value === color
              ? 'scale-110 ring-2 ring-zinc-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-[#141019]'
              : 'opacity-70 hover:scale-105 hover:opacity-100'
          )}
          style={{ backgroundColor: color }}
          aria-label={color}
          aria-pressed={value === color}
        />
      ))}
    </div>
  )
}
