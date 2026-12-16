'use client'

import { useRef, useState } from 'react'
import { AddonIntakePanel } from './AddonIntakePanel'
import { MemberManagement } from './MemberManagement'
import { extractGuildMembers } from '@/lib/grm-parse'
import type { AddonOfficersSnapshot } from '@/lib/addon-officers-data'

type DiffNew = { status: 'NEW'; name: string; change: string }
type DiffUpdated = { status: 'UPDATED'; dbName: string; uploadedName: string; change: string; dbId: string }
type DiffMissing = { name: string; id: string; claimed?: boolean; willFlag?: boolean }
type DiffConflict = { name: string; reason: string }

type DiffResult = {
  new: DiffNew[]
  updated: DiffUpdated[]
  unchanged: number
  missing: DiffMissing[]
  notInGrm?: DiffMissing[]
  conflicts?: DiffConflict[]
  leaveFlagBlocked?: string | null
  hasLastOnline: boolean
  uniqueAccountCount?: number
}

type ApplyResult = {
  added: number
  updated: number
  unchanged?: number
  flaggedLeft?: number
  errors: string[]
  warnings?: string[]
  total: number
}

type Step = 'upload' | 'preview' | 'done'

const GRM_SAVEDVARS_FOLDER =
  'C:\\Program Files (x86)\\World of Warcraft\\_forever_\\WTF\\Account\\GIDGIDDONI2000\\SavedVariables'
const GRM_SAVEDVARS_HINT = `${GRM_SAVEDVARS_FOLDER}\\Guild_Roster_Manager.lua`

const sectionHeading: React.CSSProperties = {
  fontFamily: "'Cinzel', serif",
  color: '#c9961a',
  fontSize: '1.1rem',
  letterSpacing: '0.1em',
  textTransform: 'uppercase' as const,
  marginBottom: '1rem',
}

const cardStyle: React.CSSProperties = {
  backgroundColor: '#1a1208',
  border: '1px solid #3d2e15',
  borderRadius: 12,
  padding: '1.5rem',
}

export function OfficersClient({ addonSnapshot }: { addonSnapshot: AddonOfficersSnapshot }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const folderCopiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [step, setStep] = useState<Step>('upload')
  const [folderPathCopied, setFolderPathCopied] = useState(false)
  const [rawData, setRawData] = useState<object | null>(null)
  const [fileReady, setFileReady] = useState(false)
  const [charCount, setCharCount] = useState(0)
  const [parseError, setParseError] = useState<string | null>(null)
  const [parseInfo, setParseInfo] = useState<string | null>(null)
  const [diff, setDiff] = useState<DiffResult | null>(null)
  const [diffLoading, setDiffLoading] = useState(false)
  const [diffError, setDiffError] = useState<string | null>(null)
  const [applyLoading, setApplyLoading] = useState(false)
  const [applyError, setApplyError] = useState<string | null>(null)
  const [applyResult, setApplyResult] = useState<ApplyResult | null>(null)

  function processUploadedFile(file: File) {
    setParseError(null)
    setDiff(null)
    setApplyResult(null)
    setStep('upload')
    setFileReady(false)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = (ev.target?.result as string) ?? ''
      const isLua = /\.lua$/i.test(file.name) || /^\s*[A-Za-z_][A-Za-z0-9_]*\s*=\s*\{/.test(text.replace(/^\uFEFF/, ''))
      try {
        if (isLua) {
          const result = extractGuildMembers(text)
          if (result.characters.length === 0) {
            setParseError('Read the .lua file but found no guild members in it. Make sure it is Guild_Roster_Manager.lua from SavedVariables, saved after a /reload or logout.')
            setRawData(null)
            setFileReady(false)
            return
          }
          setRawData({ characters: result.characters, uniqueAccountCount: result.uniqueAccountCount })
          setCharCount(result.characters.length)
          setParseInfo(result.guilds.length ? `Guild: ${result.guilds.join(', ')}` : null)
          setFileReady(true)
          return
        }
        const parsed = JSON.parse(text)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const chars: any[] = parsed.characters ?? (Array.isArray(parsed) ? parsed : [])
        if (chars.length === 0) {
          setParseError('No characters array found in file.')
          setRawData(null)
          setFileReady(false)
          return
        }
        setRawData(parsed as object)
        setCharCount(chars.length)
        setParseInfo(null)
        setFileReady(true)
      } catch (err) {
        setParseError(isLua
          ? `Could not read that .lua file (${(err as Error).message}). Send it to the site admin to check the format.`
          : 'Invalid JSON. Could not parse file.')
        setRawData(null)
        setFileReady(false)
      }
    }
    reader.readAsText(file)
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    processUploadedFile(file)
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files?.[0]
    if (file) processUploadedFile(file)
  }

  function handleCopyFolderPath(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    void navigator.clipboard.writeText(GRM_SAVEDVARS_FOLDER).then(() => {
      setFolderPathCopied(true)
      if (folderCopiedTimeoutRef.current) clearTimeout(folderCopiedTimeoutRef.current)
      folderCopiedTimeoutRef.current = setTimeout(() => setFolderPathCopied(false), 2000)
    })
  }

  async function handlePreview() {
    if (!rawData) return
    setDiffLoading(true)
    setDiffError(null)
    try {
      const res = await fetch('/api/officers/roster-diff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rawData),
      })
      const data = await res.json()
      if (!res.ok) {
        setDiffError(data.error ?? 'Failed to compute diff')
      } else {
        setDiff(data)
        if (typeof data.uniqueAccountCount === 'number' && rawData) {
          setRawData({ ...(rawData as object), uniqueAccountCount: data.uniqueAccountCount })
        }
        setStep('preview')
      }
    } catch {
      setDiffError('Network error. Check your connection.')
    } finally {
      setDiffLoading(false)
    }
  }

  async function handleApply() {
    if (!rawData) return
    setApplyLoading(true)
    setApplyError(null)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const raw = rawData as any
      const characters = raw.characters ?? (Array.isArray(raw) ? raw : [])
      const res = await fetch('/api/officers/roster-apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // flagLeft marks GRM rows missing from this full export as departed. Nothing is deleted.
        body: JSON.stringify({
          characters,
          flagLeft: true,
          uniqueAccountCount: typeof raw.uniqueAccountCount === 'number' ? raw.uniqueAccountCount : undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setApplyError(data.error ?? 'Apply failed')
      } else {
        setApplyResult(data)
        setStep('done')
        setRawData(null)
        setFileReady(false)
        if (fileRef.current) fileRef.current.value = ''
      }
    } catch {
      setApplyError('Network error. Check your connection.')
    } finally {
      setApplyLoading(false)
    }
  }

  function handleCancel() {
    setStep('upload')
    setDiff(null)
    setRawData(null)
    setFileReady(false)
    setParseError(null)
    setDiffError(null)
    setApplyError(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  const hasChanges = diff && (diff.new.length > 0 || diff.updated.length > 0 || diff.missing.some((m) => m.willFlag))
  const uniqueAccountCount =
    rawData && typeof (rawData as { uniqueAccountCount?: unknown }).uniqueAccountCount === 'number'
      ? (rawData as { uniqueAccountCount: number }).uniqueAccountCount
      : null
  const canSaveUniqueAccounts =
  Boolean(diff) && !hasChanges && diff!.missing.length === 0 && uniqueAccountCount != null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>

      {/* ── ROSTER SYNC ── */}
      <section>
        <p style={sectionHeading}>Roster Sync</p>

        {/* Step 1: Upload */}
        {(step === 'upload' || step === 'preview') && (
          <div style={{ ...cardStyle, marginBottom: step === 'preview' ? '1.5rem' : 0 }}>
            <div
              style={{
                border: '2px dashed #c9961a',
                borderRadius: 8,
                backgroundColor: '#241a0e',
                padding: '1.5rem',
                textAlign: 'center',
                position: 'relative',
                cursor: 'pointer',
              }}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
              onDrop={handleDrop}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".lua,.json"
                onChange={handleFile}
                style={{ display: 'none' }}
              />
              <p style={{ fontFamily: "'Cinzel', serif", color: '#c9961a', fontSize: '0.9rem', marginBottom: '0.4rem' }}>
                Drop Guild_Roster_Manager.lua here or click to browse
              </p>
              <p style={{ fontFamily: "'Spectral', serif", color: '#8a7a5a', fontSize: '0.8rem', fontStyle: 'italic', marginBottom: '0.35rem' }}>
                Do a /reload or log out in-game before copying the file. Roster JSON exports still work too.
              </p>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                onClick={(e) => e.stopPropagation()}
              >
                <p style={{ fontFamily: "'Spectral', serif", color: '#6a5a40', fontSize: '0.72rem', margin: 0, wordBreak: 'break-all', userSelect: 'text' }}>
                  First time: {GRM_SAVEDVARS_HINT}
                </p>
                <button
                  type="button"
                  onClick={handleCopyFolderPath}
                  style={{
                    flexShrink: 0,
                    backgroundColor: 'transparent',
                    color: '#c9961a',
                    border: '1px solid #3d2e15',
                    borderRadius: 4,
                    padding: '0.2rem 0.5rem',
                    fontFamily: "'Cinzel', serif",
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                  }}
                >
                  {folderPathCopied ? 'Copied' : 'Copy folder path'}
                </button>
              </div>
            </div>

            {parseError && (
              <p style={{ color: '#f87171', fontFamily: "'Spectral', serif", fontSize: '0.85rem', marginTop: '0.75rem' }}>
                {parseError}
              </p>
            )}

            {fileReady && !parseError && (
              <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <p style={{ fontFamily: "'Spectral', serif", color: '#1aff6e', fontSize: '0.9rem' }}>
                  {charCount} characters found in file{parseInfo ? ` · ${parseInfo}` : ''}
                </p>
                {diffError && (
                  <p style={{ color: '#f87171', fontFamily: "'Spectral', serif", fontSize: '0.85rem' }}>
                    {diffError}
                  </p>
                )}
                <button
                  onClick={handlePreview}
                  disabled={diffLoading}
                  style={{
                    backgroundColor: '#c9961a',
                    color: '#0d0b07',
                    border: 'none',
                    borderRadius: 6,
                    padding: '0.5rem 1.25rem',
                    fontFamily: "'Cinzel', serif",
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: diffLoading ? 'not-allowed' : 'pointer',
                    opacity: diffLoading ? 0.6 : 1,
                  }}
                >
                  {diffLoading ? 'Computing diff…' : 'Preview Changes →'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Diff Preview */}
        {step === 'preview' && diff && (
          <div style={cardStyle}>
            {/* Summary */}
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <span style={{ fontFamily: "'Cinzel', serif", fontSize: '0.8rem', color: '#1aff6e' }}>
                {diff.new.length} new
              </span>
              <span style={{ fontFamily: "'Cinzel', serif", fontSize: '0.8rem', color: '#c9961a' }}>
                {diff.updated.length} updated
              </span>
              <span style={{ fontFamily: "'Cinzel', serif", fontSize: '0.8rem', color: '#8a7a5a' }}>
                {diff.missing.length} missing
              </span>
              <span style={{ fontFamily: "'Cinzel', serif", fontSize: '0.8rem', color: '#3d2e15' }}>
                {diff.unchanged} unchanged
              </span>
            </div>

            {!hasChanges && diff.missing.length === 0 ? (
              <p style={{ fontFamily: "'Spectral', serif", color: '#8a7a5a', fontSize: '0.9rem', fontStyle: 'italic', marginBottom: '1rem' }}>
                {canSaveUniqueAccounts
                  ? `Roster matches the export (${diff.unchanged} unchanged). Save ${uniqueAccountCount} unique accounts for the Guild Hall tally.`
                  : 'Everything is up to date. Nothing to apply.'}
              </p>
            ) : (
              <div
                style={{
                  border: '1px solid #3d2e15',
                  borderRadius: 6,
                  overflow: 'hidden',
                  maxHeight: 400,
                  overflowY: 'auto',
                  marginBottom: '1.25rem',
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#0d0b07', position: 'sticky', top: 0 }}>
                      <th style={{ textAlign: 'left', padding: '8px 12px', fontFamily: "'Cinzel', serif", color: '#8a7a5a', fontSize: '0.75rem', fontWeight: 600 }}>Status</th>
                      <th style={{ textAlign: 'left', padding: '8px 12px', fontFamily: "'Cinzel', serif", color: '#8a7a5a', fontSize: '0.75rem', fontWeight: 600 }}>Name</th>
                      <th style={{ textAlign: 'left', padding: '8px 12px', fontFamily: "'Cinzel', serif", color: '#8a7a5a', fontSize: '0.75rem', fontWeight: 600 }}>Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diff.new.map((entry, i) => (
                      <tr key={`new-${i}`} style={{ borderTop: '1px solid #3d2e15' }}>
                        <td style={{ padding: '7px 12px', color: '#1aff6e', fontFamily: "'Cinzel', serif", fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                          🟢 NEW
                        </td>
                        <td style={{ padding: '7px 12px', color: '#f0e6c8', fontFamily: "'Cinzel', serif", fontSize: '0.8rem' }}>
                          {entry.name}
                        </td>
                        <td style={{ padding: '7px 12px', color: '#8a7a5a', fontFamily: "'Spectral', serif", fontSize: '0.82rem' }}>
                          {entry.change}
                        </td>
                      </tr>
                    ))}
                    {diff.updated.map((entry, i) => (
                      <tr key={`upd-${i}`} style={{ borderTop: '1px solid #3d2e15' }}>
                        <td style={{ padding: '7px 12px', color: '#c9961a', fontFamily: "'Cinzel', serif", fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                          🟡 UPDATED
                        </td>
                        <td style={{ padding: '7px 12px', color: '#f0e6c8', fontFamily: "'Cinzel', serif", fontSize: '0.8rem' }}>
                          {entry.dbName}
                        </td>
                        <td style={{ padding: '7px 12px', color: '#c9961a', fontFamily: "'Spectral', serif", fontSize: '0.82rem' }}>
                          {entry.change}
                        </td>
                      </tr>
                    ))}
                    {diff.missing.map((entry, i) => (
                      <tr key={`mis-${i}`} style={{ borderTop: '1px solid #3d2e15' }}>
                        <td style={{ padding: '7px 12px', color: '#ef4444', fontFamily: "'Cinzel', serif", fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                          🔴 MISSING
                        </td>
                        <td style={{ padding: '7px 12px', color: '#f0e6c8', fontFamily: "'Cinzel', serif", fontSize: '0.8rem' }}>
                          {entry.name}
                        </td>
                        <td style={{ padding: '7px 12px', color: '#8a7a5a', fontFamily: "'Spectral', serif", fontSize: '0.82rem', fontStyle: 'italic' }}>
                          {entry.willFlag ? 'Not in export, will be marked as left (nothing is deleted)' : 'Not in export, may have left (nothing is deleted)'}
                        </td>
                      </tr>
                    ))}
                    {(diff.conflicts ?? []).map((entry, i) => (
                      <tr key={`con-${i}`} style={{ borderTop: '1px solid #3d2e15' }}>
                        <td style={{ padding: '7px 12px', color: '#f59e0b', fontFamily: "'Cinzel', serif", fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                          ⚠️ SKIPPED
                        </td>
                        <td style={{ padding: '7px 12px', color: '#f0e6c8', fontFamily: "'Cinzel', serif", fontSize: '0.8rem' }}>
                          {entry.name}
                        </td>
                        <td style={{ padding: '7px 12px', color: '#8a7a5a', fontFamily: "'Spectral', serif", fontSize: '0.82rem', fontStyle: 'italic' }}>
                          {entry.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {applyError && (
              <p style={{ color: '#f87171', fontFamily: "'Spectral', serif", fontSize: '0.85rem', marginBottom: '1rem' }}>
                {applyError}
              </p>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {(hasChanges || canSaveUniqueAccounts) && (
                <button
                  onClick={handleApply}
                  disabled={applyLoading}
                  style={{
                    backgroundColor: '#c9961a',
                    color: '#0d0b07',
                    border: 'none',
                    borderRadius: 6,
                    padding: '0.5rem 1.25rem',
                    fontFamily: "'Cinzel', serif",
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: applyLoading ? 'not-allowed' : 'pointer',
                    opacity: applyLoading ? 0.6 : 1,
                  }}
                >
                  {applyLoading
                    ? 'Applying…'
                    : hasChanges
                      ? 'Apply Changes'
                      : 'Save account count'}
                </button>
              )}
              <button
                onClick={handleCancel}
                disabled={applyLoading}
                style={{
                  backgroundColor: 'transparent',
                  color: '#8a7a5a',
                  border: '1px solid #3d2e15',
                  borderRadius: 6,
                  padding: '0.5rem 1.25rem',
                  fontFamily: "'Cinzel', serif",
                  fontSize: '0.8rem',
                  cursor: applyLoading ? 'not-allowed' : 'pointer',
                  opacity: applyLoading ? 0.6 : 1,
                }}
              >
                {hasChanges ? 'Cancel' : 'Reset'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Done */}
        {step === 'done' && applyResult && (
          <div style={cardStyle}>
            <p style={{ fontFamily: "'Cinzel', serif", color: '#1aff6e', fontSize: '1rem', marginBottom: '0.75rem' }}>
              Import complete. {applyResult.added} added, {applyResult.updated} updated
              {(applyResult.unchanged ?? 0) > 0 ? `, ${applyResult.unchanged} unchanged` : ''}
              {applyResult.flaggedLeft ? `, ${applyResult.flaggedLeft} marked as left` : ''}.
            </p>
            {applyResult.errors.length > 0 && (
              <details style={{ marginBottom: '0.75rem' }}>
                <summary style={{ fontFamily: "'Spectral', serif", color: '#8a7a5a', fontSize: '0.85rem', cursor: 'pointer' }}>
                  {applyResult.errors.length} warning{applyResult.errors.length !== 1 ? 's' : ''}
                </summary>
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                  {applyResult.errors.map((e, i) => (
                    <li key={i} style={{ color: '#f87171', fontSize: '0.8rem', fontFamily: "'Spectral', serif" }}>{e}</li>
                  ))}
                </ul>
              </details>
            )}
            {(applyResult.warnings?.length ?? 0) > 0 && (
              <details style={{ marginBottom: '0.75rem' }}>
                <summary style={{ fontFamily: "'Spectral', serif", color: '#8a7a5a', fontSize: '0.85rem', cursor: 'pointer' }}>
                  {applyResult.warnings?.length} outside the Alliance matrix (imported anyway)
                </summary>
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
                  {(applyResult.warnings ?? []).map((w, i) => (
                    <li key={i} style={{ color: '#c4b490', fontSize: '0.8rem', fontFamily: "'Spectral', serif" }}>{w}</li>
                  ))}
                </ul>
              </details>
            )}
            <button
              onClick={() => { setStep('upload'); setApplyResult(null); setDiff(null) }}
              style={{
                background: 'none',
                border: 'none',
                color: '#8a7a5a',
                fontFamily: "'Spectral', serif",
                fontSize: '0.85rem',
                cursor: 'pointer',
                padding: 0,
                textDecoration: 'underline',
              }}
            >
              Import another file
            </button>
          </div>
        )}
      </section>

      <AddonIntakePanel initial={addonSnapshot} />

      {/* ── MEMBER MANAGEMENT ── */}
      <section>
        <p style={sectionHeading}>Member Management</p>
        <MemberManagement />
      </section>
    </div>
  )
}
