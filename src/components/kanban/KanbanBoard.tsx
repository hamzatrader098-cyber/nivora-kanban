'use client'

import { useState } from 'react'
import { Edit2, Clock, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog } from '@/components/ui/dialog'
import { ColumnContainer } from './ColumnContainer'
import { LabelManager } from './LabelManager'
import { ActivityLog } from './ActivityLog'
import { BoardWithColumns } from '@/types/database'
import { updateBoardName } from '@/lib/actions/board'
import { useRouter } from 'next/navigation'

interface KanbanBoardProps {
  initialBoard: BoardWithColumns
}

export function KanbanBoard({ initialBoard }: KanbanBoardProps) {
  const router = useRouter()
  const [board] = useState(initialBoard)
  const [isRenamingBoard, setIsRenamingBoard] = useState(false)
  const [boardName, setBoardName] = useState(board.name)
  const [showActivityLog, setShowActivityLog] = useState(false)
  const [activityLogTaskId, setActivityLogTaskId] = useState<string | null>(null)

  const handleUpdateBoardName = async () => {
    if (!boardName.trim()) return

    const { error } = await updateBoardName(board.id, boardName)
    if (error) {
      console.error('Failed to update board name:', error)
      return
    }

    setIsRenamingBoard(false)
    router.refresh()
  }

  const openActivityLog = (taskId?: string) => {
    setActivityLogTaskId(taskId || null)
    setShowActivityLog(true)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)]">
      {/* Board Header */}
      <div className="flex items-center justify-between px-8 py-4 border-b border-zinc-200/50 dark:border-zinc-700/50 bg-white/20 dark:bg-zinc-900/20 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{board.name}</h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsRenamingBoard(true)}
            className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
            aria-label="Rename board"
          >
            <Edit2 className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          {/* Label Manager */}
          <LabelManager />
          {/* Activity Log Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => openActivityLog()}
            className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
            aria-label="View activity log"
          >
            <Clock className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Board Columns container */}
      <div className="flex-1 overflow-x-auto p-8">
        <div className="flex items-start gap-6 h-full min-w-max">
          {board.columns.map((column) => (
            <ColumnContainer
              key={column.id}
              column={column}
              _boardId={board.id}
              onOpenActivityLog={openActivityLog}
            />
          ))}
        </div>
      </div>

      {/* Rename Board Dialog */}
      <Dialog
        open={isRenamingBoard}
        onOpenChange={setIsRenamingBoard}
        title="Rename Board"
        description="Enter a new name for your workspace"
      >
        <div className="space-y-4">
          <Input
            label="Board Name"
            value={boardName}
            onChange={(e) => setBoardName(e.target.value)}
            placeholder="Workspace name"
            required
            autoFocus
          />
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="ghost" onClick={() => setIsRenamingBoard(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateBoardName} disabled={!boardName.trim()}>
              Save
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Activity Log Dialog */}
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