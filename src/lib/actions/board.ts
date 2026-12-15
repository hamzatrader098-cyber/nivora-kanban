'use server'

import { createClient } from '@/lib/supabase/server'
import type { Task, BoardWithColumns, Label, ActivityLog, Column } from '@/types/database'

export async function getUserBoard(): Promise<BoardWithColumns | null> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: board } = await supabase
    .from('boards')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (!board) return null

  const { data: columns } = await supabase
    .from('columns')
    .select(`
      *,
      tasks(
        *,
        task_labels(
          label_id,
          labels(*)
        )
      )
    `)
    .eq('board_id', board.id)
    .order('position', { ascending: true })

  const columnsWithTasks = (columns || []).map(col => ({
    ...col,
    tasks: (col.tasks || []).map(task => ({
      ...task,
      labels: task.task_labels?.map((tl: { label_id: string; labels: Label }) => tl.labels).filter(Boolean) || []
    })).sort((a, b) => a.position - b.position)
  }))

  return {
    ...board,
    columns: columnsWithTasks,
  }
}

export async function createDefaultBoard(): Promise<BoardWithColumns | null> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Check if board already exists
  const { data: existingBoard } = await supabase
    .from('boards')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (existingBoard) {
    return getUserBoard()
  }

  // Create board
  const { data: board, error: boardError } = await supabase
    .from('boards')
    .insert({ user_id: user.id, name: 'NIVORA Workspace' })
    .select()
    .single()

  if (boardError || !board) return null

  // Create default columns
  const defaultColumns = [
    { board_id: board.id, name: 'To Do', position: 0 },
    { board_id: board.id, name: 'In Progress', position: 1 },
    { board_id: board.id, name: 'Review', position: 2 },
    { board_id: board.id, name: 'Done', position: 3 },
    { board_id: board.id, name: 'Archived', position: 4 },
  ]

  await supabase.from('columns').insert(defaultColumns)

  return getUserBoard()
}

export async function updateBoardName(boardId: string, name: string): Promise<{ error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  const { error } = await supabase
    .from('boards')
    .update({ name, updated_at: new Date().toISOString() })
    .eq('id', boardId)
    .eq('user_id', user.id)

  return { error: error ? new Error(error.message) : null }
}

export async function createColumn(
  boardId: string,
  name: string
): Promise<{ column: Column | null; error: Error | null }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { column: null, error: new Error('Unauthorized') }

  // Verify the board belongs to the user
  const { data: board } = await supabase
    .from('boards')
    .select('id, user_id')
    .eq('id', boardId)
    .single()

  if (!board || board.user_id !== user.id) {
    return { column: null, error: new Error('Unauthorized') }
  }

  const trimmed = name.trim()
  if (!trimmed) return { column: null, error: new Error('Column name is required') }

  const { data: lastColumn } = await supabase
    .from('columns')
    .select('position')
    .eq('board_id', boardId)
    .order('position', { ascending: false })
    .limit(1)

  const nextPosition = (lastColumn?.[0]?.position ?? -1) + 1

  const { data: column, error } = await supabase
    .from('columns')
    .insert({ board_id: boardId, name: trimmed, position: nextPosition })
    .select()
    .single()

  return { column, error: error ? new Error(error.message) : null }
}

export async function updateColumnName(columnId: string, name: string): Promise<{ error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  // Verify column belongs to user's board
  const { data: column } = await supabase
    .from('columns')
    .select('*, boards!inner(user_id)')
    .eq('id', columnId)
    .single()

  if (!column || column.boards.user_id !== user.id) {
    return { error: new Error('Unauthorized') }
  }

  const { error } = await supabase
    .from('columns')
    .update({ name, updated_at: new Date().toISOString() })
    .eq('id', columnId)

  return { error: error ? new Error(error.message) : null }
}

export async function reorderColumns(columns: { id: string; position: number }[]): Promise<{ error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  // Verify all columns belong to user
  const columnIds = columns.map(c => c.id)
  const { data: userColumns } = await supabase
    .from('columns')
    .select('id, boards!inner(user_id)')
    .in('id', columnIds)

  const allOwned = userColumns?.every(c => c.boards.user_id === user.id)
  if (!allOwned) return { error: new Error('Unauthorized') }

  const updates = columns.map(({ id, position }) =>
    supabase.from('columns').update({ position, updated_at: new Date().toISOString() }).eq('id', id)
  )

  const results = await Promise.all(updates)
  const firstError = results.find(r => r.error)
  
  return { error: firstError?.error ? new Error(firstError.error.message) : null }
}

export async function createTask(columnId: string, title: string, description: string | null, priority: 'low' | 'medium' | 'high'): Promise<{ task: Task | null; error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { task: null, error: new Error('Unauthorized') }

  // Verify column belongs to user's board
  const { data: column } = await supabase
    .from('columns')
    .select('*, boards!inner(user_id)')
    .eq('id', columnId)
    .single()

  if (!column || column.boards.user_id !== user.id) {
    return { task: null, error: new Error('Unauthorized') }
  }

  // Get max position
  const { data: tasks } = await supabase
    .from('tasks')
    .select('position')
    .eq('column_id', columnId)
    .order('position', { ascending: false })
    .limit(1)

  const maxPosition = tasks?.[0]?.position ?? -1

  const { data: task, error } = await supabase
    .from('tasks')
    .insert({
      column_id: columnId,
      title,
      description,
      priority,
      position: maxPosition + 1,
    })
    .select()
    .single()

  return { task, error: error ? new Error(error.message) : null }
}

export async function updateTask(taskId: string, updates: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'column_id' | 'position'>>): Promise<{ error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  // Verify task belongs to user's board
  const { data: task } = await supabase
    .from('tasks')
    .select('*, columns!inner(boards!inner(user_id))')
    .eq('id', taskId)
    .single()

  if (!task || task.columns.boards.user_id !== user.id) {
    return { error: new Error('Unauthorized') }
  }

  // If moving to different column, verify target column belongs to user
  if (updates.column_id) {
    const { data: targetColumn } = await supabase
      .from('columns')
      .select('*, boards!inner(user_id)')
      .eq('id', updates.column_id)
      .single()

    if (!targetColumn || targetColumn.boards.user_id !== user.id) {
      return { error: new Error('Unauthorized') }
    }
  }

  const { error } = await supabase
    .from('tasks')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', taskId)

  return { error: error ? new Error(error.message) : null }
}

export async function deleteTask(taskId: string): Promise<{ error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  // Verify task belongs to user's board
  const { data: task } = await supabase
    .from('tasks')
    .select('*, columns!inner(boards!inner(user_id))')
    .eq('id', taskId)
    .single()

  if (!task || task.columns.boards.user_id !== user.id) {
    return { error: new Error('Unauthorized') }
  }

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)

  return { error: error ? new Error(error.message) : null }
}

export async function moveTask(
  taskId: string,
  targetColumnId: string,
  targetIndex: number
): Promise<{ error: Error | null }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  // Verify task and target column belong to the user's board
  const { data: task } = await supabase
    .from('tasks')
    .select('id, column_id, columns!inner(boards!inner(user_id))')
    .eq('id', taskId)
    .single()

  if (!task || task.columns.boards.user_id !== user.id) {
    return { error: new Error('Unauthorized') }
  }

  const { data: targetColumn } = await supabase
    .from('columns')
    .select('id, boards!inner(user_id)')
    .eq('id', targetColumnId)
    .single()

  if (!targetColumn || targetColumn.boards.user_id !== user.id) {
    return { error: new Error('Unauthorized') }
  }

  const { data: targetTasks } = await supabase
    .from('tasks')
    .select('id, position')
    .eq('column_id', targetColumnId)
    .order('position', { ascending: true })

  const ordered = (targetTasks || []).filter((t) => t.id !== taskId).map((t) => t.id)
  const index = Math.max(0, Math.min(targetIndex, ordered.length))
  ordered.splice(index, 0, taskId)

  const payload = ordered.map((id, position) => ({
    id,
    column_id: targetColumnId,
    position,
  }))

  const { error } = await supabase.rpc('update_task_positions', { tasks: payload })

  return { error: error ? new Error(error.message) : null }
}

// Label actions
export async function getUserLabels(): Promise<{ labels: Label[]; error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { labels: [], error: new Error('Unauthorized') }

  const { data: labels, error } = await supabase
    .from('labels')
    .select('*')
    .eq('user_id', user.id)
    .order('name', { ascending: true })

  return { labels: labels || [], error: error ? new Error(error.message) : null }
}

export async function createLabel(name: string, color: string = '#6366f1'): Promise<{ label: Label | null; error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { label: null, error: new Error('Unauthorized') }

  const { data: label, error } = await supabase
    .from('labels')
    .insert({ user_id: user.id, name, color })
    .select()
    .single()

  return { label, error: error ? new Error(error.message) : null }
}

export async function updateLabel(labelId: string, updates: Partial<Pick<Label, 'name' | 'color'>>): Promise<{ error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  // Verify label belongs to user
  const { data: label } = await supabase
    .from('labels')
    .select('*')
    .eq('id', labelId)
    .eq('user_id', user.id)
    .single()

  if (!label) {
    return { error: new Error('Label not found') }
  }

  const { error } = await supabase
    .from('labels')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', labelId)

  return { error: error ? new Error(error.message) : null }
}

export async function deleteLabel(labelId: string): Promise<{ error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  // Verify label belongs to user
  const { data: label } = await supabase
    .from('labels')
    .select('*')
    .eq('id', labelId)
    .eq('user_id', user.id)
    .single()

  if (!label) {
    return { error: new Error('Label not found') }
  }

  const { error } = await supabase
    .from('labels')
    .delete()
    .eq('id', labelId)

  return { error: error ? new Error(error.message) : null }
}

// Task label actions
export async function addLabelToTask(taskId: string, labelId: string): Promise<{ error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  // Verify task belongs to user's board
  const { data: task } = await supabase
    .from('tasks')
    .select('*, columns!inner(boards!inner(user_id))')
    .eq('id', taskId)
    .single()

  if (!task || task.columns.boards.user_id !== user.id) {
    return { error: new Error('Unauthorized') }
  }

  // Verify label belongs to user
  const { data: label } = await supabase
    .from('labels')
    .select('*')
    .eq('id', labelId)
    .eq('user_id', user.id)
    .single()

  if (!label) {
    return { error: new Error('Label not found') }
  }

  const { error } = await supabase
    .from('task_labels')
    .insert({ task_id: taskId, label_id: labelId })

  return { error: error ? new Error(error.message) : null }
}

export async function removeLabelFromTask(taskId: string, labelId: string): Promise<{ error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: new Error('Unauthorized') }

  // Verify task belongs to user's board
  const { data: task } = await supabase
    .from('tasks')
    .select('*, columns!inner(boards!inner(user_id))')
    .eq('id', taskId)
    .single()

  if (!task || task.columns.boards.user_id !== user.id) {
    return { error: new Error('Unauthorized') }
  }

  const { error } = await supabase
    .from('task_labels')
    .delete()
    .eq('task_id', taskId)
    .eq('label_id', labelId)

  return { error: error ? new Error(error.message) : null }
}

// Activity log actions
export async function getUserActivityLogs(limit: number = 50, offset: number = 0): Promise<{ logs: ActivityLog[]; error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { logs: [], error: new Error('Unauthorized') }

  const { data: logs, error } = await supabase
    .rpc('get_user_activity_logs', { p_limit: limit, p_offset: offset })

  return { logs: logs || [], error: error ? new Error(error.message) : null }
}

export async function getTaskActivityLogs(taskId: string, limit: number = 50): Promise<{ logs: ActivityLog[]; error: Error | null }> {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { logs: [], error: new Error('Unauthorized') }

  // Verify task belongs to user's board
  const { data: task } = await supabase
    .from('tasks')
    .select('*, columns!inner(boards!inner(user_id))')
    .eq('id', taskId)
    .single()

  if (!task || task.columns.boards.user_id !== user.id) {
    return { logs: [], error: new Error('Unauthorized') }
  }

  const { data: logs, error } = await supabase
    .rpc('get_task_activity_logs', { p_task_id: taskId, p_limit: limit })

  return { logs: logs || [], error: error ? new Error(error.message) : null }
}