import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { KanbanBoard } from '@/components/kanban/KanbanBoard'
import { getUserBoard, createDefaultBoard } from '@/lib/actions/board'

export const dynamic = 'force-dynamic'

export default async function BoardPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/auth/login')
  }

  let board = await getUserBoard()
  if (!board) {
    board = await createDefaultBoard()
  }

  if (!board) {
    return <div className="p-8 text-rose-500">Failed to load board</div>
  }

  return <KanbanBoard initialBoard={board} />
}