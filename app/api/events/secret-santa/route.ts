import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { isValidGiftRanking } from '@/lib/secret-santa-gifts'
import { isSecretSantaSignupOpen, isUsersActiveCharacter } from '@/lib/secret-santa'

function closedMessage() {
  return NextResponse.json({ error: 'Secret Santa sign-ups are closed.' }, { status: 403 })
}

async function requireUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

async function assertOwnedCharacter(userId: string, characterId: string) {
  const admin = createAdminClient()
  const { data: char } = await admin
    .from('characters')
    .select('id, claimed_by, user_id, left_guild_at, hide_from_roster')
    .eq('id', characterId)
    .maybeSingle()
  if (!char || !isUsersActiveCharacter(char, userId)) return null
  return char
}

export async function POST(req: Request) {
  if (!isSecretSantaSignupOpen()) return closedMessage()

  const { supabase, user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null) as {
    characterId?: string
    spec?: string
    giftRanking?: unknown
  } | null

  const characterId = body?.characterId
  const spec = body?.spec?.trim() ?? ''
  const giftRanking = body?.giftRanking

  if (!characterId || spec.length < 2) {
    return NextResponse.json({ error: 'Choose a character and enter your spec.' }, { status: 400 })
  }
  if (!isValidGiftRanking(giftRanking)) {
    return NextResponse.json({ error: 'Please rank every gift category.' }, { status: 400 })
  }
  if (spec.length > 80) {
    return NextResponse.json({ error: 'Please shorten your spec.' }, { status: 400 })
  }

  const char = await assertOwnedCharacter(user.id, characterId)
  if (!char) {
    return NextResponse.json({ error: 'That character is not on your active roster.' }, { status: 403 })
  }

  const { error } = await supabase.from('secret_santa_signups').insert({
    user_id: user.id,
    character_id: characterId,
    spec,
    gift_wish: '',
    gift_ranking: giftRanking,
  })

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'That character is already signed up.' }, { status: 409 })
    }
    console.error('secret_santa insert', error)
    return NextResponse.json({ error: 'Sign-up failed.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}

export async function PATCH(req: Request) {
  if (!isSecretSantaSignupOpen()) return closedMessage()

  const { supabase, user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null) as {
    signupId?: string
    spec?: string
    giftRanking?: unknown
  } | null

  const signupId = body?.signupId
  const spec = body?.spec?.trim() ?? ''
  const giftRanking = body?.giftRanking

  if (!signupId || spec.length < 2) {
    return NextResponse.json({ error: 'Invalid update.' }, { status: 400 })
  }
  if (!isValidGiftRanking(giftRanking)) {
    return NextResponse.json({ error: 'Please rank every gift category.' }, { status: 400 })
  }

  const { data: row } = await supabase
    .from('secret_santa_signups')
    .select('id')
    .eq('id', signupId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!row) return NextResponse.json({ error: 'Sign-up not found.' }, { status: 404 })

  const { error } = await supabase
    .from('secret_santa_signups')
    .update({
      spec,
      gift_ranking: giftRanking,
      updated_at: new Date().toISOString(),
    })
    .eq('id', signupId)
    .eq('user_id', user.id)

  if (error) {
    console.error('secret_santa update', error)
    return NextResponse.json({ error: 'Could not save changes.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request) {
  if (!isSecretSantaSignupOpen()) return closedMessage()

  const { supabase, user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const signupId = new URL(req.url).searchParams.get('signupId')
  if (!signupId) return NextResponse.json({ error: 'Missing sign-up id.' }, { status: 400 })

  const { error } = await supabase
    .from('secret_santa_signups')
    .delete()
    .eq('id', signupId)
    .eq('user_id', user.id)

  if (error) {
    console.error('secret_santa delete', error)
    return NextResponse.json({ error: 'Could not withdraw.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}