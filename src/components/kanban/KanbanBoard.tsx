'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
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
  GripVertical,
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
import { updateBoardName, createTask, createColumn, moveTask } from '@/lib/actions/board'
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

  const [isCreatingColumn, setIsCreatingColumn] = useState(false)
  const [newColumnName, setNewColumnName] = useState('')
  const [submittingColumn, setSubmittingColumn] = useState(false)
  const [columnError, setColumnError] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // Pointer-first collision detection: prefer the task under the cursor so the
  // drop lands exactly where the card is; fall back to the column, then corners.
  const collisionDetection = useCallback<CollisionDetection>((args) => {
    const pointerCollisions = pointerWithin(args)
    if (pointerCollisions.length > 0) {
      const taskCollisions = pointerCollisions.filter(
        (collision) => collision.data?.droppableContainer?.data?.current?.type === 'task'
      )
      return taskCollisions.length > 0 ? taskCollisions : pointerCollisions
    }

    const closest = closestCorners(args)
    const closestTasks = closest.filter(
      (collision) => collision.data?.droppableContainer?.data?.current?.type === 'task'
    )
    return closestTasks.length > 0 ? closestTasks : closest
  }, [])

  // Latest board snapshot, so drag handlers never act on stale state.
  const columnsRef = useRef<ColumnWithTasks[]>(columns)
  columnsRef.current = columns

  const dragOriginRef = useRef<{
    columnId: string
    index: number
    snapshot: ColumnWithTasks[]
  } | null>(null)

  // Keep the local board in sync with fresh server data after router.refresh()
  useEffect(() => {
    setColumns(initialBoard.columns as unknown as ColumnWithTasks[])
    setBoardName(initialBoard.name)
    setDraftBoardName(initialBoard.name)
  }, [initialBoard])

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

  const handleCreateColumn = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newColumnName.trim()) return

    setSubmittingColumn(true)
    setColumnError(null)

    const { column, error } = await createColumn(initialBoard.id, newColumnName)

    if (error || !column) {
      setColumnError(error?.message ?? 'Could not create the column.')
      setSubmittingColumn(false)
      return
    }

    // Show it immediately; router.refresh() reconciles with the server.
    setColumns((prev) => [...prev, { ...column, tasks: [] } as ColumnWithTasks])
    setNewColumnName('')
    setSubmittingColumn(false)
    setIsCreatingColumn(false)
    router.refresh()
  }

  const locateTask = (cols: ColumnWithTasks[], taskId: string) => {
    for (const column of cols) {
      const task = column.tasks.find((t) => t.id === taskId)
      if (task) return { task, column }
    }
    return null
  }

  const resolveColumn = (cols: ColumnWithTasks[], overId: string) =>
    cols.find((column) => column.id === overId) ??
    cols.find((column) => column.tasks.some((task) => task.id === overId))

  const handleDragStart = (event: DragStartEvent) => {    const found = locateTask(columnsRef.current, String(event.active.id))
    if (!found) return

    setActiveTask(found.task)
    dragOriginRef.current = {
      columnId: found.column.id,
      index: found.column.tasks.findIndex((task) => task.id === found.task.id),
      snapshot: columnsRef.current,
    }
  }

  // Live preview: the card actually slides into the new column while dragging.
  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event
    if (!over) return

    const activeId = String(active.id)
    const overId = String(over.id)
    if (activeId === overId) return

    const cols = columnsRef.current
    const source = locateTask(cols, activeId)
    const targetColumn = resolveColumn(cols, overId)
    if (!source || !targetColumn) return

    if (source.column.id === targetColumn.id) {
      const from = targetColumn.tasks.findIndex((task) => task.id === activeId)
      const to = targetColumn.tasks.findIndex((task) => task.id === overId)
      if (from < 0 || to < 0 || from === to) return

      setColumns(
        cols.map((column) =>
          column.id === targetColumn.id
            ? { ...column, tasks: arrayMove(column.tasks, from, to) }
            : column
        )
      )
      return
    }

    const insertAt = targetColumn.tasks.findIndex((task) => task.id === overId)
    setColumns(
      cols.map((column) => {
        if (column.id === source.column.id) {
          return { ...column, tasks: column.tasks.filter((task) => task.id !== activeId) }
        }
        if (column.id === targetColumn.id) {
          const tasks = [...column.tasks]
          tasks.splice(insertAt < 0 ? tasks.length : insertAt, 0, source.task)
          return { ...column, tasks }
        }
        return column
      })
    )
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    const activeId = String(active.id)
    const origin = dragOriginRef.current
    dragOriginRef.current = null
    setActiveTask(null)

    if (!over) {
      if (origin) setColumns(origin.snapshot)
      return
    }

    const overId = String(over.id)
    const before = columnsRef.current
    let next = before

    if (activeId !== overId) {
      const source = locateTask(before, activeId)
      const targetColumn = resolveColumn(before, overId)

      if (source && targetColumn) {
        if (source.column.id === targetColumn.id) {
          const from = targetColumn.tasks.findIndex((task) => task.id === activeId)
          const to = targetColumn.tasks.findIndex((task) => task.id === overId)
          if (from >= 0 && to >= 0 && from !== to) {
            next = before.map((column) =>
              column.id === targetColumn.id
                ? { ...column, tasks: arrayMove(column.tasks, from, to) }
                : column
            )
          }
        } else {
          const insertAt = targetColumn.tasks.findIndex((task) => task.id === overId)
          next = before.map((column) => {
            if (column.id === source.column.id) {
              return { ...column, tasks: column.tasks.filter((task) => task.id !== activeId) }
            }
            if (column.id === targetColumn.id) {
              const tasks = [...column.tasks]
              tasks.splice(insertAt < 0 ? tasks.length : insertAt, 0, source.task)
              return { ...column, tasks }
            }
            return column
          })
        }
      }
    }

    const destination = resolveColumn(next, activeId)
    if (!destination) {
      setColumns(next)
      return
    }

    const newIndex = destination.tasks.findIndex((task) => task.id === activeId)
    setColumns(next)

    const changed =
      !origin || origin.columnId !== destination.id || origin.index !== newIndex
    if (!changed) return

    setIsSyncing(true)
    const { error } = await moveTask(activeId, destination.id, newIndex)
    setIsSyncing(false)

    if (error) {
      if (origin) setColumns(origin.snapshot)
      setMoveError('Could not save the new order. Try again.')
      setTimeout(() => setMoveError(null), 4000)
      return
    }

    router.refresh()
  }

  const handleDragCancel = () => {
    const origin = dragOriginRef.current
    dragOriginRef.current = null
    if (origin) setColumns(origin.snapshot)
    setActiveTask(null)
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
            id="kanban-board"
            sensors={sensors}
            collisionDetection={collisionDetection}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
            autoScroll={{ threshold: { x: 0.15, y: 0.2 }, acceleration: 14, interval: 5 }}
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
                onClick={() => setIsCreatingColumn(true)}
                className="flex h-11 w-[220px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300/70 text-sm font-medium text-zinc-400 transition-colors hover:border-violet-400/60 hover:text-violet-500 dark:border-white/10 dark:text-zinc-500 dark:hover:text-violet-300"
              >
                <Plus className="h-4 w-4" />
                Add column
              </button>
            </div>

            <DragOverlay
              dropAnimation={{ duration: 200, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}
              style={{ cursor: 'grabbing' }}
            >
              {activeTask ? (
                <div
                  className="w-[272px] scale-[1.02] rotate-[1.5deg] cursor-grabbing rounded-2xl border border-violet-400/40
                    bg-white/95 p-3.5 shadow-[0_34px_60px_-18px_rgba(76,29,149,0.6)] backdrop-blur-xl
                    ring-2 ring-violet-400/20 dark:bg-[#1b1526]/95"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-white/10 dark:text-zinc-300">
                      <span
                        className={cn('h-1.5 w-1.5 rounded-full', getPriorityDot(activeTask.priority))}
                      />
                      {activeTask.priority}
                    </span>
                    <GripVertical className="h-3.5 w-3.5 text-violet-400/70" />
                  </div>
                  <p className="mt-2 text-[13.5px] font-medium leading-snug text-zinc-900 dark:text-white">
                    {activeTask.title}
                  </p>
                  {activeTask.labels.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {activeTask.labels.slice(0, 3).map((label) => (
                        <span
                          key={label.id}
                          className="rounded-md border px-1.5 py-0.5 text-[10px] font-medium"
                          style={{
                            backgroundColor: `${label.color}18`,
                            borderColor: `${label.color}35`,
                            color: label.color,
                          }}
                        >
                          {label.name}
                        </span>
                      ))}
                    </div>
                  )}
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

      {/* New Column Dialog */}
      <Dialog
        open={isCreatingColumn}
        onOpenChange={(open) => {
          setIsCreatingColumn(open)
          if (!open) {
            setNewColumnName('')
            setColumnError(null)
          }
        }}
        title="Add a column"
        description="Give this stage of work a short, clear name."
      >
        <form onSubmit={handleCreateColumn} className="space-y-5">
          <Input
            label="Column name"
            value={newColumnName}
            onChange={(e) => setNewColumnName(e.target.value)}
            placeholder="e.g. Blocked, Testing, Ideas"
            required
            autoFocus
          />

          {columnError && (
            <p className="text-sm text-rose-500" role="alert">
              {columnError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setIsCreatingColumn(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submittingColumn || !newColumnName.trim()}>
              {submittingColumn ? 'Creating…' : 'Create column'}
            </Button>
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
