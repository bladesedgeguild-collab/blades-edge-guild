import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Log in to suggest an event.' }, { status: 401 })

  const body = await req.json().catch(() => null) as { idea?: string; details?: string | null } | null
  const idea = body?.idea?.trim() ?? ''
  const details = body?.details?.trim() || null

  if (idea.length < 3) {
    return NextResponse.json({ error: 'Please describe your event idea.' }, { status: 400 })
  }
  if (idea.length > 120) {
    return NextResponse.json({ error: 'Keep the event idea under 120 characters.' }, { status: 400 })
  }
  if (details && details.length > 500) {
    return NextResponse.json({ error: 'Keep details under 500 characters.' }, { status: 400 })
  }

  const { error } = await supabase.from('event_suggestions').insert({
    user_id: user.id,
    idea,
    details,
  })

  if (error) {
    console.error('event_suggestions insert', error)
    return NextResponse.json({ error: 'Could not save your suggestion.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}