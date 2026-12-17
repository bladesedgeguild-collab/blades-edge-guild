import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { formatProfessionNames } from '@/lib/profession-labels'

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const name = request.nextUrl.searchParams.get('name')?.trim() ?? ''
  const lastName = request.nextUrl.searchParams.get('last_name')?.trim() ?? ''

  if (!name || !lastName) {
    return NextResponse.json({ error: 'name and last_name are required' }, { status: 400 })
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: row } = await admin
    .from('characters')
    .select('id, rank_name, professions(name, skill_level, is_primary)')
    .ilike('name', name)
    .ilike('last_name', lastName)
    .maybeSingle()

  if (!row) {
    return NextResponse.json({ onRoster: false })
  }

  const professions = row.professions ?? []
  const professionsDisplay = formatProfessionNames(professions) || null

  return NextResponse.json({
    onRoster: true,
    rank_name: row.rank_name,
    professions,
    professionsDisplay,
  })
}