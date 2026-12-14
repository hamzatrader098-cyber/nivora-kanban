'use client'

import { DragEndEvent } from '@dnd-kit/core'
import { GripVertical, MoreHorizontal, Trash2, Edit2, Tag, X } from 'lucide-react'
import { cn, getPriorityColor } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownItem, DropdownSeparator } from '@/components/ui/dropdown'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Task, TaskPriority, Label } from '@/types/database'
import { updateTask, deleteTask, getUserLabels, addLabelToTask, removeLabelFromTask } from '@/lib/actions/board'
import { Clock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface TaskCardProps {
  task: Task & { labels: Label[] }
  _columnId: string
  _onDragStart?: () => void
  _onDragEnd?: (event: DragEndEvent) => void
  onOpenActivityLog?: (taskId: string) => void
}

const priorityOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

export function TaskCard({ task, _columnId, _onDragStart, _onDragEnd, onOpenActivityLog }: TaskCardProps) {
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(task.title)
  const [editDescription, setEditDescription] = useState(task.description || '')
  const [editPriority, setEditPriority] = useState<TaskPriority>(task.priority)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [showLabelMenu, setShowLabelMenu] = useState(false)
  const [availableLabels, setAvailableLabels] = useState<Label[]>([])
  const [loadingLabels, setLoadingLabels] = useState(false)

  const loadLabels = async () => {
    setLoadingLabels(true)
    const { labels, error } = await getUserLabels()
    if (!error) {
      setAvailableLabels(labels)
    }
    setLoadingLabels(false)
  }

  const handleAddLabel = async (labelId: string) => {
    const { error } = await addLabelToTask(task.id, labelId)
    if (!error) {
      router.refresh()
    }
    setShowLabelMenu(false)
  }

  const handleRemoveLabel = async (labelId: string) => {
    const { error } = await removeLabelFromTask(task.id, labelId)
    if (!error) {
      router.refresh()
    }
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

  const assignedLabelIds = new Set(task.labels.map(l => l.id))
  const unassignedLabels = availableLabels.filter(l => !assignedLabelIds.has(l.id))

  return (
    <div>
      <div
        className={cn(
          'group relative bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl',
          'border border-zinc-200/50 dark:border-zinc-700/50',
          'rounded-xl p-4 transition-all duration-200',
          'hover:border-indigo-500/30 hover:shadow-lg hover:shadow-indigo-500/10',
          'cursor-grab active:cursor-grabbing',
          'focus-within:ring-2 focus-within:ring-indigo-500/30'
        )}
      >
        {/* Drag handle */}
        <div
          className="absolute -left-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
          aria-label="Drag task"
        >
          <GripVertical className="h-5 w-5" />
        </div>

        {/* Priority badge */}
        <div className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mb-2', getPriorityColor(task.priority))}>
          {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
        </div>

        {/* Task title */}
        <h3 className="font-medium text-zinc-900 dark:text-zinc-100 mb-1 line-clamp-2">{task.title}</h3>

        {/* Task description */}
        {task.description && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 line-clamp-2 mb-3">{task.description}</p>
        )}

        {/* Labels */}
        {task.labels.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {task.labels.map((label) => (
              <span
                key={label.id}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium"
                style={{ backgroundColor: label.color + '20', color: label.color }}
              >
                {label.name}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemoveLabel(label.id)
                  }}
                  className="hover:opacity-70 transition-opacity"
                  aria-label={`Remove ${label.name} label`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Dropdown menu */}
        <div className="absolute top-2 right-2">
          <DropdownMenu
            trigger={<Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"><MoreHorizontal className="h-4 w-4" /></Button>}
            align="right"
          >
            <DropdownItem
              onClick={() => setIsEditing(true)}
              icon={<Edit2 className="h-4 w-4" />}
            >
              Edit
            </DropdownItem>
            <DropdownSeparator />
            <DropdownItem
              onClick={() => {
                setShowLabelMenu(true)
                loadLabels()
              }}
              icon={<Tag className="h-4 w-4" />}
            >
              Manage Labels
            </DropdownItem>
            <DropdownItem
              onClick={() => onOpenActivityLog?.(task.id)}
              icon={<Clock className="h-4 w-4" />}
            >
              View Activity
            </DropdownItem>
            <DropdownSeparator />
            <DropdownItem
              onClick={handleDelete}
              disabled={isDeleting}
              danger
              icon={<Trash2 className="h-4 w-4" />}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </DropdownItem>
          </DropdownMenu>
        </div>

        {/* Delete error */}
        {deleteError && (
          <div className="mt-2 p-2 text-xs text-rose-500 bg-rose-50 dark:bg-rose-900/20 rounded-lg">
            {deleteError}
          </div>
        )}
      </div>

      {/* Label Management Dialog */}
      <Dialog
        open={showLabelMenu}
        onOpenChange={setShowLabelMenu}
        title="Manage Labels"
        description="Add or remove labels from this task"
      >
        <div className="space-y-4 max-h-80 overflow-y-auto">
          {loadingLabels ? (
            <div className="text-center py-4 text-zinc-500 dark:text-zinc-400">Loading labels...</div>
          ) : availableLabels.length === 0 ? (
            <div className="text-center py-4 text-zinc-500 dark:text-zinc-400">
              No labels created yet. Create labels from the board header.
            </div>
          ) : (
            <div className="space-y-2">
              {availableLabels.map((label) => {
                const isAssigned = assignedLabelIds.has(label.id)
                return (
                  <button
                    key={label.id}
                    onClick={() => isAssigned ? handleRemoveLabel(label.id) : handleAddLabel(label.id)}
                    className={cn(
                      'w-full flex items-center gap-3 p-3 rounded-xl border transition-all duration-200 text-left',
                      isAssigned
                        ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300 dark:border-indigo-700'
                        : 'bg-white/50 dark:bg-zinc-800/50 border-zinc-200/50 dark:border-zinc-700/50 hover:border-indigo-300 dark:hover:border-indigo-700'
                    )}
                  >
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: label.color }}
                    />
                    <span className="font-medium text-zinc-900 dark:text-zinc-100 flex-1">{label.name}</span>
                    {isAssigned && (
                      <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">Assigned</span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={isEditing}
        onOpenChange={setIsEditing}
        title="Edit Task"
        description="Make changes to your task"
      >
        <div className="space-y-4">
          <Input
            label="Title"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="Task title"
            required
            autoFocus
          />
          <Textarea
            label="Description"
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            placeholder="Add details..."
            rows={3}
          />
          <Select
            label="Priority"
            value={editPriority}
            onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
            options={priorityOptions}
          />
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="ghost" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!editTitle.trim()}>
              Save Changes
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}