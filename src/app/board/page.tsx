'use client'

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