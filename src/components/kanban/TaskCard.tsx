'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, MoreHorizontal, Trash2, Pencil, Tag, X, History, Clock3 } from 'lucide-react'
import { cn, getPriorityColor, getPriorityDot, timeAgo } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownItem, DropdownSeparator } from '@/components/ui/dropdown'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Task, TaskPriority, Label } from '@/types/database'
import {
  updateTask,
  deleteTask,
  getUserLabels,
  addLabelToTask,
  removeLabelFromTask,
} from '@/lib/actions/board'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface TaskCardProps {
  task: Task & { labels: Label[] }
  _columnId: string
  onOpenActivityLog?: (taskId: string) => void
}

const priorityOptions = [
  { value: 'low', label: 'Low priority' },
  { value: 'medium', label: 'Medium priority' },
  { value: 'high', label: 'High priority' },
]

export function TaskCard({ task, onOpenActivityLog }: TaskCardProps) {
  const router = useRouter()
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { type: 'task' } })

  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(task.title)
  const [editDescription, setEditDescription] = useState(task.description || '')
  const [editPriority, setEditPriority] = useState<TaskPriority>(task.priority)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [showLabelMenu, setShowLabelMenu] = useState(false)
  const [availableLabels, setAvailableLabels] = useState<Label[]>([])
  const [loadingLabels, setLoadingLabels] = useState(false)

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const loadLabels = async () => {
    setLoadingLabels(true)
    const { labels, error } = await getUserLabels()
    if (!error) setAvailableLabels(labels)
    setLoadingLabels(false)
  }

  const handleAddLabel = async (labelId: string) => {
    const { error } = await addLabelToTask(task.id, labelId)
    if (!error) router.refresh()
    setShowLabelMenu(false)
  }

  const handleRemoveLabel = async (labelId: string) => {
    const { error } = await removeLabelFromTask(task.id, labelId)
    if (!error) router.refresh()
  }

  const handleSave = async () => {
    const { error } = await updateTask(task.id, {
      title: editTitle,
      description: editDescription || null,
      priority: editPriority,
    })

    if (error) {
      console.error('Failed to update task:', error)
      return
    }

    setIsEditing(false)
    router.refresh()
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    setDeleteError(null)

    const { error } = await deleteTask(task.id)

    if (error) {
      setDeleteError(error.message)
      setIsDeleting(false)
      return
    }

    router.refresh()
  }

  const assignedLabelIds = new Set(task.labels.map((l) => l.id))
  const unassignedLabels = availableLabels.filter((l) => !assignedLabelIds.has(l.id))

  return (
    <div>
      <article
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        className={cn(
          'group relative cursor-grab overflow-hidden rounded-2xl border p-3.5 transition-[border-color,background-color,box-shadow,transform] duration-200 active:cursor-grabbing',
          'border-zinc-200/70 bg-white/75 dark:border-white/[0.06] dark:bg-[#1a1523]/70',
          'hover:-translate-y-0.5 hover:border-violet-400/40 hover:shadow-[0_18px_35px_-22px_rgba(76,29,149,0.55)]',
          'dark:hover:border-violet-400/25 dark:hover:bg-[#1f1930]/80',
          isDragging &&
            'rotate-1 scale-[1.01] border-dashed border-violet-400/60 bg-violet-500/[0.06] opacity-40 shadow-none'
        )}
      >
        {/* Priority + menu */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
              getPriorityColor(task.priority)
            )}
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', getPriorityDot(task.priority))} />
            {task.priority}
          </span>

          <div
            className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-3.5 w-3.5 text-zinc-300 dark:text-zinc-600" aria-hidden="true" />
            <DropdownMenu
              align="right"
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label="Task options"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              }
            >
              <DropdownItem onClick={() => setIsEditing(true)} icon={<Pencil className="h-4 w-4" />}>
                Edit task
              </DropdownItem>
              <DropdownItem
                onClick={() => {
                  setShowLabelMenu(true)
                  loadLabels()
                }}
                icon={<Tag className="h-4 w-4" />}
              >
                Manage labels
              </DropdownItem>
              <DropdownItem
                onClick={() => onOpenActivityLog?.(task.id)}
                icon={<History className="h-4 w-4" />}
              >
                View activity
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem
                onClick={handleDelete}
                disabled={isDeleting}
                danger
                icon={<Trash2 className="h-4 w-4" />}
              >
                {isDeleting ? 'Deleting…' : 'Delete task'}
              </DropdownItem>
            </DropdownMenu>
          </div>
        </div>

        {/* Title + description */}
        <h3 className="mt-2.5 text-[13.5px] font-medium leading-snug text-zinc-900 dark:text-zinc-50">
          {task.title}
        </h3>
        {task.description && (
          <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
            {task.description}
          </p>
        )}

        {/* Labels */}
        {task.labels.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {task.labels.map((label) => (
              <span
                key={label.id}
                className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: `${label.color}18`,
                  borderColor: `${label.color}35`,
                  color: label.color,
                }}
              >
                {label.name}
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemoveLabel(label.id)
                  }}
                  className="opacity-60 transition-opacity hover:opacity-100"
                  aria-label={`Remove ${label.name} label`}
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        {deleteError && (
          <div className="mt-2 rounded-lg bg-rose-500/10 p-1.5 text-[11px] text-rose-500">
            {deleteError}
          </div>
        )}

        {/* Footer */}
        <div className="mt-3 flex items-center justify-between border-t border-zinc-200/60 pt-2 dark:border-white/[0.05]">
          <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400 dark:text-zinc-500">
            <Clock3 className="h-3 w-3" />
            {timeAgo(task.updated_at)}
          </span>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onOpenActivityLog?.(task.id)}
            className="rounded-md px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 transition-colors hover:bg-violet-500/10 hover:text-violet-500 dark:text-zinc-500"
          >
            Activity
          </button>
        </div>
      </article>

      {/* Label Management Dialog */}
      <Dialog
        open={showLabelMenu}
        onOpenChange={setShowLabelMenu}
        title="Manage labels"
        description="Tap a label to attach or detach it from this task."
      >
        <div className="space-y-2">
          {loadingLabels ? (
            <div className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">Loading labels…</div>
          ) : availableLabels.length === 0 ? (
            <div className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No labels yet. Create them from the Labels menu.
            </div>
          ) : (
            availableLabels.map((label) => {
              const isAssigned = assignedLabelIds.has(label.id)
              return (
                <button
                  key={label.id}
                  type="button"
                  onClick={() => (isAssigned ? handleRemoveLabel(label.id) : handleAddLabel(label.id))}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200',
                    isAssigned
                      ? 'border-violet-400/40 bg-violet-500/10'
                      : 'border-zinc-200/70 bg-white/50 hover:border-violet-300/60 dark:border-white/[0.06] dark:bg-white/[0.03]'
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                    style={{ backgroundColor: label.color }}
                  />
                  <span className="flex-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {label.name}
                  </span>
                  {isAssigned && (
                    <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-300">
                      Attached
                    </span>
                  )}
                </button>
              )
            })
          )}
          {unassignedLabels.length === 0 && availableLabels.length > 0 && (
            <p className="pt-2 text-center text-xs text-zinc-400 dark:text-zinc-500">
              Every label is attached to this task.
            </p>
          )}
        </div>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={isEditing}
        onOpenChange={setIsEditing}
        title="Edit task"
        description="Update the details and keep the board accurate."
      >
        <div className="space-y-5">
          <Input
            label="Title"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="Task title"
            autoFocus
          />
          <Textarea
            label="Description"
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            placeholder="Add details…"
            rows={3}
          />
          <Select
            label="Priority"
            value={editPriority}
            onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
            options={priorityOptions}
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!editTitle.trim()}>
              Save changes
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
