import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { generateAddonUploadToken } from '@/lib/addon-token'
import { isOfficerUser } from '@/lib/officer'

async function officerAdmin() {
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
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
  if (!(await isOfficerUser(admin, user.id))) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { admin, userId: user.id }
}

export async function GET() {
  const gate = await officerAdmin()
  if ('error' in gate) return gate.error
  const { admin } = gate

  const { data, error } = await admin
    .from('addon_upload_tokens')
    .select('id, label, created_at, revoked_at, last_used_at')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ tokens: data ?? [] })
}

export async function POST(request: NextRequest) {
  const gate = await officerAdmin()
  if ('error' in gate) return gate.error
  const { admin, userId } = gate

  const body = (await request.json().catch(() => ({}))) as { label?: string }
  const { plain, hash } = generateAddonUploadToken()

  const { data, error } = await admin
    .from('addon_upload_tokens')
    .insert({
      token_hash: hash,
      label: body.label?.trim() || 'Companion uploader',
      created_by: userId,
    })
    .select('id, label, created_at')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({
    token: plain,
    meta: data,
    hint: 'Copy now — the plain token is shown only once.',
  })
}

export async function DELETE(request: NextRequest) {
  const gate = await officerAdmin()
  if ('error' in gate) return gate.error
  const { admin } = gate

  const body = (await request.json().catch(() => ({}))) as { id?: string }
  if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  const { error } = await admin
    .from('addon_upload_tokens')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', body.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}