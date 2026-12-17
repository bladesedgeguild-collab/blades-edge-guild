import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET() {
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

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: profile } = await admin
    .from('users')
    .select('has_completed_onboarding, claimed_character_id')
    .eq('id', user.id)
    .single()

  if (!profile) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
  }

  let main: {
    id: string
    name: string
    last_name: string | null
    class: string
    race: string | null
    level: number
  } | null = null

  const alts: { id: string; name: string; last_name: string | null; class: string }[] = []

  if (profile.claimed_character_id) {
    const { data: mainChar } = await admin
      .from('characters')
      .select('id, name, last_name, class, race, level')
      .eq('id', profile.claimed_character_id)
      .single()

    if (mainChar) {
      main = mainChar
    }

    const { data: altRows } = await admin
      .from('characters')
      .select('id, name, last_name, class')
      .eq('claimed_by', user.id)
      .neq('id', profile.claimed_character_id)
      .is('left_guild_at', null)
      .eq('hide_from_roster', false)
      .order('level', { ascending: false })

    for (const alt of altRows ?? []) {
      alts.push({
        id: alt.id,
        name: alt.name,
        last_name: alt.last_name,
        class: alt.class,
      })
    }
  }

  return NextResponse.json({
    has_completed_onboarding: profile.has_completed_onboarding === true,
    claimed_character_id: profile.claimed_character_id,
    main,
    alts,
  })
}