'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import {
  Plus,
  Pencil,
  Layers,
  Timer,
  CheckCircle2,
  Tag,
  History,
  Cloud,
  User,
  LogOut,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Dialog } from '@/components/ui/dialog'
import { DropdownMenu, DropdownItem, DropdownSeparator } from '@/components/ui/dropdown'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Avatar } from '@/components/ui/avatar'
import { BoardSidebar } from '@/components/board/BoardSidebar'
import { ColumnContainer } from './ColumnContainer'
import { LabelManager } from './LabelManager'
import { ActivityLog } from './ActivityLog'
import { BoardWithColumns, Column, Task, TaskPriority, Label } from '@/types/database'
import { updateBoardName, createTask, moveTask } from '@/lib/actions/board'
import { useAuth } from '@/lib/auth-context'
import { cn, getPriorityDot, initials } from '@/lib/utils'

type TaskWithLabels = Task & { labels: Label[] }
type ColumnWithTasks = Column & { tasks: TaskWithLabels[] }

interface KanbanBoardProps {
  initialBoard: BoardWithColumns
}

const priorityOptions = [
  { value: 'low', label: 'Low priority' },
  { value: 'medium', label: 'Medium priority' },
  { value: 'high', label: 'High priority' },
]

export function KanbanBoard({ initialBoard }: KanbanBoardProps) {
  const router = useRouter()
  const { user, signOut } = useAuth()

  const [boardName, setBoardName] = useState(initialBoard.name)
  const [columns, setColumns] = useState<ColumnWithTasks[]>(
    initialBoard.columns as unknown as ColumnWithTasks[]
  )
  const [activeTask, setActiveTask] = useState<TaskWithLabels | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  const [moveError, setMoveError] = useState<string | null>(null)

  const [isRenamingBoard, setIsRenamingBoard] = useState(false)
  const [draftBoardName, setDraftBoardName] = useState(initialBoard.name)

  const [showActivityLog, setShowActivityLog] = useState(false)
  const [activityLogTaskId, setActivityLogTaskId] = useState<string | null>(null)
  const [showLabels, setShowLabels] = useState(false)

  const [isCreatingTask, setIsCreatingTask] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskDescription, setNewTaskDescription] = useState('')
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium')
  const [newTaskColumn, setNewTaskColumn] = useState(initialBoard.columns[0]?.id ?? '')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  // Keep the local board in sync with fresh server data after router.refresh()
  useEffect(() => {
    setColumns(initialBoard.columns as unknown as ColumnWithTasks[])
    setBoardName(initialBoard.name)
    setDraftBoardName(initialBoard.name)
  }, [initialBoard])

  const findTask = useCallback(
    (taskId: string) => {
      for (const column of columns) {
        const task = column.tasks.find((t) => t.id === taskId)
        if (task) return { task, column }
      }
      return null
    },
    [columns]
  )

  const stats = useMemo(() => {
    const total = columns.reduce((sum, column) => sum + column.tasks.length, 0)
    const inProgress =
      columns.find((c) => c.name.toLowerCase().includes('progress'))?.tasks.length ?? 0
    const done = columns.find((c) => c.name.toLowerCase().includes('done'))?.tasks.length ?? 0
    return { total, inProgress, done }
  }, [columns])

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0] || 'User'

  const openActivityLog = (taskId?: string) => {
    setActivityLogTaskId(taskId || null)
    setShowActivityLog(true)
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth/login')
  }

  const handleRenameBoard = async () => {
    if (!draftBoardName.trim()) return
    const { error } = await updateBoardName(initialBoard.id, draftBoardName.trim())
    if (error) {
      console.error('Failed to update board name:', error)
      return
    }
    setBoardName(draftBoardName.trim())
    setIsRenamingBoard(false)
    router.refresh()
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTaskTitle.trim() || !newTaskColumn) return

    setCreating(true)
    setCreateError(null)

    const { error } = await createTask(
      newTaskColumn,
      newTaskTitle.trim(),
      newTaskDescription.trim() || null,
      newTaskPriority
    )

    if (error) {
      setCreateError(error.message)
      setCreating(false)
      return
    }

    setNewTaskTitle('')
    setNewTaskDescription('')
    setNewTaskPriority('medium')
    setIsCreatingTask(false)
    setCreating(false)
    router.refresh()
  }

  const handleDragStart = (event: DragStartEvent) => {
    const found = findTask(String(event.active.id))
    if (found) setActiveTask(found.task)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    setActiveTask(null)
    if (!over) return

    const activeId = String(active.id)
    const overId = String(over.id)

    const source = findTask(activeId)
    if (!source) return

    const sourceColumn = source.column
    const targetColumn =
      columns.find((column) => column.id === overId) ??
      columns.find((column) => column.tasks.some((task) => task.id === overId))

    if (!targetColumn) return

    const overIndex =
      targetColumn.id === overId
        ? targetColumn.tasks.length
        : targetColumn.tasks.findIndex((task) => task.id === overId)

    let nextColumns: ColumnWithTasks[]
    let newIndex: number

    if (sourceColumn.id === targetColumn.id) {
      const currentIndex = sourceColumn.tasks.findIndex((task) => task.id === activeId)
      if (currentIndex === overIndex) return
      const reordered = arrayMove(sourceColumn.tasks, currentIndex, overIndex)
      newIndex = reordered.findIndex((task) => task.id === activeId)
      nextColumns = columns.map((column) =>
        column.id === sourceColumn.id ? { ...column, tasks: reordered } : column
      )
    } else {
      nextColumns = columns.map((column) => {
        if (column.id === sourceColumn.id) {
          return { ...column, tasks: column.tasks.filter((task) => task.id !== activeId) }
        }
        if (column.id === targetColumn.id) {
          const next = [...column.tasks]
          next.splice(overIndex < 0 ? next.length : overIndex, 0, source.task)
          return { ...column, tasks: next }
        }
        return column
      })
      newIndex =
        nextColumns
          .find((column) => column.id === targetColumn.id)
          ?.tasks.findIndex((task) => task.id === activeId) ?? 0
    }

    setColumns(nextColumns)
    setIsSyncing(true)

    const { error } = await moveTask(activeId, targetColumn.id, newIndex)

    setIsSyncing(false)
    if (error) {
      setMoveError('Could not save the new order. Refreshing…')
      setTimeout(() => setMoveError(null), 4000)
    }
    router.refresh()
  }

  return (
    <div className="flex h-screen w-full gap-3 p-3 sm:gap-4 sm:p-4">
      <BoardSidebar
        onOpenLabels={() => setShowLabels(true)}
        onOpenActivity={() => openActivityLog()}
        taskCount={stats.total}
      />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl glass-panel">
        {/* Top bar */}
        <header className="flex flex-col gap-4 border-b border-zinc-200/50 px-4 pt-4 pb-3 sm:px-6 dark:border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsRenamingBoard(true)}
                className="group flex min-w-0 items-center gap-2 text-left"
                aria-label="Rename board"
              >
                <h1 className="truncate text-xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-[22px]">
                  {boardName}
                </h1>
                <span className="rounded-lg p-1 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100 dark:text-zinc-500">
                  <Pencil className="h-3.5 w-3.5" />
                </span>
              </button>
              <span className="hidden rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-600 sm:inline-flex dark:text-emerald-300">
                Live
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {isSyncing && (
                <span className="mr-1 inline-flex items-center gap-1.5 rounded-full border border-violet-500/20 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-600 dark:text-violet-300">
                  <Cloud className="h-3 w-3 animate-pulse" />
                  Saving
                </span>
              )}
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowLabels(true)}
                  aria-label="Manage labels"
                >
                  <Tag className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => openActivityLog()}
                  aria-label="View activity log"
                >
                  <History className="h-4 w-4" />
                </Button>
              </div>
              <ThemeToggle />
              <Button onClick={() => setIsCreatingTask(true)} size="sm" className="h-9 px-3.5">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">New task</span>
              </Button>
              <DropdownMenu
                align="right"
                trigger={
                  <button
                    className="ml-1 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50"
                    aria-label="Account menu"
                  >
                    <Avatar
                      src={user?.user_metadata?.avatar_url}
                      alt={displayName}
                      fallback={initials(displayName)}
                      size="sm"
                      className="ring-white/40 dark:ring-white/10"
                    />
                  </button>
                }
              >
                <div className="border-b border-zinc-200/50 px-4 py-2.5 dark:border-white/[0.06]">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{user?.email}</p>
                </div>
                <DropdownItem onClick={() => router.push('/profile')} icon={<User className="h-4 w-4" />}>
                  Profile settings
                </DropdownItem>
                <DropdownSeparator />
                <DropdownItem onClick={handleSignOut} danger icon={<LogOut className="h-4 w-4" />}>
                  Sign out
                </DropdownItem>
              </DropdownMenu>
            </div>
          </div>

          {/* Compact stats */}
          <div className="flex flex-wrap items-center gap-2">
            <StatChip icon={Layers} label="Tasks" value={stats.total} tone="violet" />
            <StatChip icon={Timer} label="In progress" value={stats.inProgress} tone="amber" />
            <StatChip icon={CheckCircle2} label="Completed" value={stats.done} tone="emerald" />
            {moveError && (
              <span className="rounded-full border border-rose-500/25 bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-600 dark:text-rose-300">
                {moveError}
              </span>
            )}
          </div>
        </header>

        {/* Board */}
        <div className="scroll-thin flex-1 overflow-x-auto overflow-y-hidden px-4 pt-4 pb-4 sm:px-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setActiveTask(null)}
          >
            <div className="flex h-full min-w-max items-start gap-4">
              {columns.map((column) => (
                <ColumnContainer
                  key={column.id}
                  column={column}
                  _boardId={initialBoard.id}
                  onOpenActivityLog={openActivityLog}
                />
              ))}

              <button
                type="button"
                onClick={() => setIsCreatingTask(true)}
                className="flex h-11 w-[290px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300/70 text-sm font-medium text-zinc-400 transition-colors hover:border-violet-400/60 hover:text-violet-500 dark:border-white/10 dark:text-zinc-500 dark:hover:text-violet-300"
              >
                <Plus className="h-4 w-4" />
                Add column task
              </button>
            </div>

            <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2,0,0,1)' }}>
              {activeTask ? (
                <div
                  className="w-[272px] rotate-2 rounded-2xl border border-violet-400/30 bg-white/95 p-4
                    shadow-[0_30px_60px_-20px_rgba(76,29,149,0.55)] backdrop-blur-xl
                    dark:bg-[#191322]/95"
                >
                  <div className="flex items-center gap-2">
                    <span className={cn('h-1.5 w-1.5 rounded-full', getPriorityDot(activeTask.priority))} />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      {activeTask.priority}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-zinc-900 dark:text-white">
                    {activeTask.title}
                  </p>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      </main>

      {/* Rename Board Dialog */}
      <Dialog
        open={isRenamingBoard}
        onOpenChange={setIsRenamingBoard}
        title="Rename board"
        description="Give your workspace a name that fits."
      >
        <div className="space-y-5">
          <Input
            label="Board name"
            value={draftBoardName}
            onChange={(e) => setDraftBoardName(e.target.value)}
            placeholder="Workspace name"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIsRenamingBoard(false)}>
              Cancel
            </Button>
            <Button onClick={handleRenameBoard} disabled={!draftBoardName.trim()}>
              Save changes
            </Button>
          </div>
        </div>
      </Dialog>

      {/* New Task Dialog */}
      <Dialog
        open={isCreatingTask}
        onOpenChange={setIsCreatingTask}
        title="Create a task"
        description="Drop it in the right column and keep moving."
      >
        <form onSubmit={handleCreateTask} className="space-y-5">
          <Input
            label="Title"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="What needs to get done?"
            required
            autoFocus
          />
          <Textarea
            label="Description"
            value={newTaskDescription}
            onChange={(e) => setNewTaskDescription(e.target.value)}
            placeholder="Add a little more context…"
            rows={3}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Priority"
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
              options={priorityOptions}
            />
            <Select
              label="Column"
              value={newTaskColumn}
              onChange={(e) => setNewTaskColumn(e.target.value)}
              options={columns.map((column) => ({ value: column.id, label: column.name }))}
            />
          </div>

          {createError && (
            <p className="text-sm text-rose-500" role="alert">
              {createError}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              {(['low', 'medium', 'high'] as TaskPriority[]).map((priority) => (
                <span
                  key={priority}
                  className={cn(
                    'h-1.5 w-6 rounded-full transition-opacity',
                    getPriorityDot(priority),
                    newTaskPriority === priority ? 'opacity-100' : 'opacity-25'
                  )}
                />
              ))}
              <span className="ml-1 text-[11px] capitalize text-zinc-400 dark:text-zinc-500">
                {newTaskPriority}
              </span>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => setIsCreatingTask(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creating || !newTaskTitle.trim()}>
                {creating ? 'Creating…' : 'Create task'}
              </Button>
            </div>
          </div>
        </form>
      </Dialog>

      <LabelManager open={showLabels} onOpenChange={setShowLabels} />

      {showActivityLog && (
        <ActivityLog
          taskId={activityLogTaskId}
          onClose={() => {
            setShowActivityLog(false)
            setActivityLogTaskId(null)
          }}
        />
      )}
    </div>
  )
}

function StatChip({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number
  tone: 'violet' | 'amber' | 'emerald'
}) {
  const tones = {
    violet: 'border-violet-500/20 bg-violet-500/[0.08] text-violet-600 dark:text-violet-300',
    amber: 'border-amber-500/20 bg-amber-500/[0.08] text-amber-600 dark:text-amber-300',
    emerald: 'border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-600 dark:text-emerald-300',
  }

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-zinc-200/60 bg-white/50 px-3 py-1.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
      <span className={cn('flex h-6 w-6 items-center justify-center rounded-lg border', tones[tone])}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
        {label}
      </span>
      <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">{value}</span>
    </div>
  )
}
