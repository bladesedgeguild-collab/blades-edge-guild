import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { parseBladesEdgeSavedVariables } from '@/lib/addon-parse'
import { persistAddonReport } from '@/lib/addon-persist'
import { isOfficerUser } from '@/lib/officer'

/** Manual Officers-page upload fallback (session auth). */
export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (c) => c.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
      },
    },
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
  if (!(await isOfficerUser(admin, user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const bodyText = await request.text()
  if (!bodyText.trim()) {
    return NextResponse.json({ error: 'Empty body' }, { status: 400 })
  }

  let parsed
  try {
    parsed = parseBladesEdgeSavedVariables(bodyText)
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not parse SavedVariables' },
      { status: 400 },
    )
  }

  try {
    const { reportId } = await persistAddonReport(admin, {
      tokenId: null,
      source: 'officers_manual',
      parsed,
    })
    return NextResponse.json({
      ok: true,
      reportId,
      characters: parsed.characters.length,
      rosterEntries: parsed.rosterSnapshot?.entries.length ?? 0,
    })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Persist failed' },
      { status: 500 },
    )
  }
}