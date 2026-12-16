import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { parseBladesEdgeSavedVariables } from '@/lib/addon-parse'
import { persistAddonReport } from '@/lib/addon-persist'
import { addonUploadRateLimited, hashAddonToken } from '@/lib/addon-token'

export const runtime = 'nodejs'

function readToken(request: NextRequest): string | null {
  const auth = request.headers.get('authorization')
  if (auth?.startsWith('Bearer ')) return auth.slice(7).trim() || null
  const header = request.headers.get('x-addon-token')
  return header?.trim() || null
}

/** Public addon companion upload (token auth, rate limited). */
export async function POST(request: NextRequest) {
  const plain = readToken(request)
  if (!plain) {
    return NextResponse.json({ error: 'Missing upload token' }, { status: 401 })
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )

  const hash = hashAddonToken(plain)
  const { data: row, error: tokErr } = await admin
    .from('addon_upload_tokens')
    .select('id, revoked_at, last_used_at')
    .eq('token_hash', hash)
    .maybeSingle()

  if (tokErr) return NextResponse.json({ error: tokErr.message }, { status: 500 })
  if (!row || row.revoked_at) {
    return NextResponse.json({ error: 'Invalid or revoked token' }, { status: 401 })
  }

  if (addonUploadRateLimited(row.last_used_at as string | null)) {
    return NextResponse.json(
      { error: 'Rate limited: one upload per token every 10 minutes' },
      { status: 429 },
    )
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
      tokenId: row.id as string,
      source: 'api',
      parsed,
    })
    await admin
      .from('addon_upload_tokens')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', row.id)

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