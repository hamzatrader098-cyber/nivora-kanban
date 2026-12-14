'use client'

import { useState } from 'react'
import { Plus, MoreVertical, Edit2 } from 'lucide-react'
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

interface ColumnContainerProps {
  column: Column & { tasks: (Task & { labels: Label[] })[] }
  _boardId: string
  onOpenActivityLog?: (taskId: string) => void
}

const priorityOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

export function ColumnContainer({ column, _boardId, onOpenActivityLog }: ColumnContainerProps) {
  const router = useRouter()
  const [isAddingTask, setIsAddingTask] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [isRenaming, setIsRenaming] = useState(false)
  const [columnName, setColumnName] = useState(column.name)

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    setIsSubmitting(true)
    setError(null)

    const { error } = await createTask(column.id, title, description || null, priority)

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

    const { error } = await updateColumnName(column.id, columnName)
    if (error) {
      console.error('Failed to rename column:', error)
      return
    }

    setIsRenaming(false)
    router.refresh()
  }

  return (
    <div className="flex flex-col w-80 shrink-0 bg-white/40 dark:bg-zinc-900/40 backdrop-blur-2xl border border-zinc-200/30 dark:border-zinc-700/30 rounded-2xl max-h-[calc(100vh-12rem)]">
      {/* Column Header */}
      <div className="p-4 border-b border-zinc-200/50 dark:border-zinc-700/50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-hidden">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">{column.name}</h2>
          <span className="px-2 py-0.5 rounded-full bg-zinc-200/50 dark:bg-zinc-800 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {column.tasks.length}
          </span>
        </div>

        <DropdownMenu
          trigger={<Button variant="ghost" size="icon" className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"><MoreVertical className="h-4 w-4" /></Button>}
          align="right"
        >
          <DropdownItem
            onClick={() => setIsRenaming(true)}
            icon={<Edit2 className="h-4 w-4" />}
          >
            Rename Column
          </DropdownItem>
        </DropdownMenu>
      </div>

      {/* Task List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {column.tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            _columnId={column.id}
            _onDragStart={() => {}}
            _onDragEnd={() => {}}
            onOpenActivityLog={onOpenActivityLog}
          />
        ))}

        {column.tasks.length === 0 && (
          <div className="text-center py-8 text-sm text-zinc-400 dark:text-zinc-500">
            No tasks yet
          </div>
        )}
      </div>

      {/* Column Footer */}
      <div className="p-4 border-t border-zinc-200/50 dark:border-zinc-700/50">
        <Button
          variant="ghost"
          className="w-full justify-start text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800"
          onClick={() => setIsAddingTask(true)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Task
        </Button>
      </div>

      {/* Add Task Dialog */}
      <Dialog
        open={isAddingTask}
        onOpenChange={setIsAddingTask}
        title={`Add Task to ${column.name}`}
        description="Create a new task in this column"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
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
            placeholder="Add details..."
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

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsAddingTask(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !title.trim()}>
              {isSubmitting ? 'Creating...' : 'Create Task'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Rename Column Dialog */}
      <Dialog
        open={isRenaming}
        onOpenChange={setIsRenaming}
        title="Rename Column"
        description="Enter a new name for this column"
      >
        <div className="space-y-4">
          <Input
            label="Column Name"
            value={columnName}
            onChange={(e) => setColumnName(e.target.value)}
            placeholder="Column name"
            required
            autoFocus
          />
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="ghost" onClick={() => setIsRenaming(false)}>
              Cancel
            </Button>
            <Button onClick={handleRenameColumn} disabled={!columnName.trim()}>
              Save
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}