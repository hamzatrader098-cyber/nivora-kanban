'use client'

import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { useDndContext } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus, MoreHorizontal, Pencil, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Dialog } from '@/components/ui/dialog'
import { DropdownMenu, DropdownItem } from '@/components/ui/dropdown'
import { TaskCard } from './TaskCard'
import { Column, Task, TaskPriority, Label } from '@/types/database'
import { createTask, updateColumnName } from '@/lib/actions/board'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

interface ColumnContainerProps {
  column: Column & { tasks: (Task & { labels: Label[] })[] }
  _boardId: string
  onOpenActivityLog?: (taskId: string) => void
}

const priorityOptions = [
  { value: 'low', label: 'Low priority' },
  { value: 'medium', label: 'Medium priority' },
  { value: 'high', label: 'High priority' },
]

function getAccent(name: string) {
  const value = name.toLowerCase()
  if (value.includes('progress'))
    return { dot: 'bg-amber-400', glow: 'shadow-[0_0_14px_rgba(251,191,36,0.7)]' }
  if (value.includes('review'))
    return { dot: 'bg-violet-400', glow: 'shadow-[0_0_14px_rgba(167,139,250,0.7)]' }
  if (value.includes('done'))
    return { dot: 'bg-emerald-400', glow: 'shadow-[0_0_14px_rgba(52,211,153,0.7)]' }
  if (value.includes('archive'))
    return { dot: 'bg-zinc-400', glow: 'shadow-[0_0_14px_rgba(161,161,170,0.5)]' }
  return { dot: 'bg-sky-400', glow: 'shadow-[0_0_14px_rgba(56,189,248,0.7)]' }
}

export function ColumnContainer({ column, _boardId, onOpenActivityLog }: ColumnContainerProps) {
  const router = useRouter()
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { type: 'column' } })
  const { active, over } = useDndContext()

  // Highlight the column the card is currently hovering, whether the pointer is
  // over the column background or one of its cards.
  const isDragging = Boolean(active)
  const isActiveDropTarget =
    isDragging &&
    (over?.id === column.id || column.tasks.some((task) => task.id === over?.id))

  const [isAddingTask, setIsAddingTask] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [isRenaming, setIsRenaming] = useState(false)
  const [columnName, setColumnName] = useState(column.name)

  const accent = getAccent(column.name)

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    setIsSubmitting(true)
    setError(null)

    const { error } = await createTask(column.id, title.trim(), description || null, priority)

    if (error) {
      setError(error.message)
      setIsSubmitting(false)
      return
    }

    setTitle('')
    setDescription('')
    setPriority('medium')
    setIsAddingTask(false)
    setIsSubmitting(false)
    router.refresh()
  }

  const handleRenameColumn = async () => {
    if (!columnName.trim()) return

    const { error } = await updateColumnName(column.id, columnName.trim())
    if (error) {
      console.error('Failed to rename column:', error)
      return
    }

    setIsRenaming(false)
    router.refresh()
  }

  return (
    <section
      ref={setNodeRef}
      className={cn(
        'flex h-full w-[290px] shrink-0 flex-col rounded-2xl border transition-all duration-200',
        'border-zinc-200/60 bg-white/45 dark:border-white/[0.06] dark:bg-white/[0.025]',
        'shadow-[0_18px_40px_-30px_rgba(15,23,42,0.5)]',
        isDragging && 'border-dashed border-zinc-300/70 dark:border-white/[0.1]',
        (isOver || isActiveDropTarget) &&
          'border-violet-400/50 bg-violet-500/[0.06] shadow-[0_20px_50px_-28px_rgba(139,92,246,0.65)] dark:border-violet-400/35'
      )}
    >
      {/* Column header */}
      <div className="flex items-center gap-2 px-3.5 pt-3.5 pb-2.5">
        <span className={cn('h-2 w-2 rounded-full', accent.dot, accent.glow)} />
        <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-tight text-zinc-800 dark:text-zinc-100">
          {column.name}
        </h2>
        <span className="rounded-md border border-zinc-200/70 bg-white/70 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500 dark:border-white/[0.06] dark:bg-white/[0.05] dark:text-zinc-400">
          {column.tasks.length}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setIsAddingTask(true)}
          aria-label={`Add task to ${column.name}`}
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
        <DropdownMenu
          align="right"
          trigger={
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Column options">
              <MoreHorizontal className="h-3.5 w-3.5" />
            </Button>
          }
        >
          <DropdownItem onClick={() => setIsRenaming(true)} icon={<Pencil className="h-4 w-4" />}>
            Rename column
          </DropdownItem>
        </DropdownMenu>
      </div>

      {/* Task list */}
      <div className="scroll-thin min-h-[64px] flex-1 overflow-y-auto px-2.5 pb-1">
        <SortableContext
          items={column.tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex flex-col gap-2.5">
            {column.tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                _columnId={column.id}
                onOpenActivityLog={onOpenActivityLog}
              />
            ))}
          </div>
        </SortableContext>

        {column.tasks.length === 0 && (
          <div
            className={cn(
              'flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition-colors',
              isActiveDropTarget
                ? 'border-violet-400/60 bg-violet-500/[0.08]'
                : 'border-zinc-300/60 dark:border-white/10'
            )}
          >
            <Inbox
              className={cn(
                'h-5 w-5',
                isActiveDropTarget ? 'text-violet-400' : 'text-zinc-300 dark:text-zinc-600'
              )}
            />
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              {isDragging ? 'Drop the card here' : 'Nothing here yet — drop a task or add one.'}
            </p>
          </div>
        )}
      </div>

      {/* Column footer */}
      <div className="p-2.5 pt-2">
        <button
          type="button"
          onClick={() => setIsAddingTask(true)}
          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-900/[0.04] hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100"
        >
          <Plus className="h-3.5 w-3.5" />
          Add task
        </button>
      </div>

      {/* Add Task Dialog */}
      <Dialog
        open={isAddingTask}
        onOpenChange={setIsAddingTask}
        title={`Add task to ${column.name}`}
        description="A clear title beats a long description."
      >
        <form onSubmit={handleCreateTask} className="space-y-5">
          <Input
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            required
            autoFocus
          />
          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add details…"
            rows={3}
          />
          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            options={priorityOptions}
          />

          {error && (
            <p className="text-sm text-rose-500" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setIsAddingTask(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !title.trim()}>
              {isSubmitting ? 'Creating…' : 'Create task'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Rename Column Dialog */}
      <Dialog
        open={isRenaming}
        onOpenChange={setIsRenaming}
        title="Rename column"
        description="Keep your workflow language consistent."
      >
        <div className="space-y-5">
          <Input
            label="Column name"
            value={columnName}
            onChange={(e) => setColumnName(e.target.value)}
            placeholder="Column name"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIsRenaming(false)}>
              Cancel
            </Button>
            <Button onClick={handleRenameColumn} disabled={!columnName.trim()}>
              Save changes
            </Button>
          </div>
        </div>
      </Dialog>
    </section>
  )
}
