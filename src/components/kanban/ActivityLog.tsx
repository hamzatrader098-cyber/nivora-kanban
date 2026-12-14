'use client'

import { useState, useEffect } from 'react'
import { X, Clock, Tag, ArrowRight, Edit2, Trash2, Plus, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import type { ActivityLog as ActivityLogType, ActivityAction } from '@/types/database'
import { getTaskActivityLogs, getUserActivityLogs } from '@/lib/actions/board'
import { cn, formatDate } from '@/lib/utils'

interface ActivityLogProps {
  taskId: string | null
  onClose: () => void
}

const actionIcons: Record<ActivityAction, React.ComponentType<{ className?: string }>> = {
  created: Plus,
  updated: Edit2,
  deleted: Trash2,
  moved: ArrowRight,
  label_added: Tag,
  label_removed: Tag,
  renamed: Edit2,
  label_created: Tag,
  label_deleted: Tag,
  label_renamed: Tag,
}

const actionColors: Record<ActivityAction, string> = {
  created: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20',
  updated: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20',
  deleted: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20',
  moved: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20',
  label_added: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20',
  label_removed: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20',
  renamed: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20',
  label_created: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20',
  label_deleted: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20',
  label_renamed: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20',
}

const actionLabels: Record<ActivityAction, string> = {
  created: 'Created',
  updated: 'Updated',
  deleted: 'Deleted',
  moved: 'Moved',
  label_added: 'Label Added',
  label_removed: 'Label Removed',
  renamed: 'Renamed',
  label_created: 'Label Created',
  label_deleted: 'Label Deleted',
  label_renamed: 'Label Renamed',
}

export function ActivityLog({ taskId, onClose }: ActivityLogProps) {
  const [logs, setLogs] = useState<ActivityLogType[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let mounted = true
    const fetchLogs = async () => {
      setIsLoading(true)
      let result
      if (taskId) {
        result = await getTaskActivityLogs(taskId, showAll ? 100 : 20)
      } else {
        result = await getUserActivityLogs(showAll ? 100 : 20)
      }
      if (mounted && !result.error) {
        setLogs(result.logs)
      }
      if (mounted) {
        setIsLoading(false)
      }
    }
    fetchLogs()
    return () => { mounted = false }
  }, [taskId, showAll])

  const getActionDetails = (log: ActivityLogType) => {
    const details = log.details as Record<string, unknown>
    const action = log.action as ActivityAction

    switch (action) {
      case 'created':
        return `Task created in column`
      case 'updated': {
        const parts = []
        if (details.old_title !== details.new_title) parts.push('title')
        if (details.old_description !== details.new_description) parts.push('description')
        if (details.old_priority !== details.new_priority) parts.push(`priority to ${details.new_priority}`)
        return parts.length > 0 ? `Updated ${parts.join(', ')}` : 'Task updated'
      }
      case 'deleted':
        return `Task "${details.title}" deleted`
      case 'moved': {
        const fromCol = details.old_column_id
        const toCol = details.new_column_id
        return `Moved between columns`
      }
      case 'label_added':
        return `Added label "${details.label_name}"`
      case 'label_removed':
        return `Removed label "${details.label_name}"`
      case 'renamed':
        return `Renamed from "${details.old_name}" to "${details.new_name}"`
      case 'label_created':
        return `Created label "${details.label_name}"`
      case 'label_deleted':
        return `Deleted label "${details.label_name}"`
      case 'label_renamed':
        return `Renamed label from "${details.old_name}" to "${details.new_name}"`
      default:
        return log.action
    }
  }

  return (
    <Dialog
      open={true}
      onOpenChange={onClose}
      title={taskId ? 'Task Activity' : 'Recent Activity'}
      description={taskId ? 'History of changes to this task' : 'Your recent activity across all tasks'}
    >
      <div className="space-y-3 max-h-[60vh] overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-8 text-zinc-500 dark:text-zinc-400">
            <Package className="h-12 w-12 mx-auto mb-3 text-zinc-300 dark:text-zinc-600" />
            <p>No activity recorded yet</p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {logs.map((log, index) => {
                const action = log.action as ActivityAction
                const Icon = actionIcons[action] || Clock
                const colorClass = actionColors[action] || 'text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800'
                const actionLabel = actionLabels[action] || log.action

                return (
                  <div
                    key={log.id}
                    className="flex gap-3 pb-3 last:pb-0 border-b border-zinc-200/50 dark:border-zinc-700/50 last:border-0"
                  >
                    <div className={cn('flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center', colorClass)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={cn('text-xs font-medium capitalize', colorClass.replace('bg-', '').replace('dark:bg-', 'dark:bg-'))}>
                          {actionLabel}
                        </span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          {formatDate(log.created_at)}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-700 dark:text-zinc-300 mt-0.5">
                        {getActionDetails(log)}
                      </p>
                      {log.task_id && !taskId && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                          Task ID: {log.task_id.slice(0, 8)}...
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            {logs.length >= 20 && !showAll && (
              <Button
                variant="ghost"
                className="w-full justify-center text-zinc-600 dark:text-zinc-400"
                onClick={() => setShowAll(true)}
              >
                Load more activity
              </Button>
            )}
          </>
        )}
      </div>
    </Dialog>
  )
}