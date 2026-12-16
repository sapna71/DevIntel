'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, CircleDashed, GitPullRequest, Loader2, Minus, Play, Square, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { buildFixCatalog, kindLabel, type FixItem, type FixKind } from '@/lib/fix-catalog'
import { cn } from '@/lib/utils'
import { useRepo } from '../repo-context'
import { Segmented, SeverityPill } from '../primitives'

type ItemState = 'queued' | 'patching' | 'verifying' | 'fixed' | 'manual'
type Phase = 'select' | 'running' | 'done'
type LogLine = { t: string; text: string; tone?: 'ok' | 'warn' | 'muted' }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function AutofixDialog() {
  const { repoId, autofixOpen, setAutofixOpen } = useRepo()
  return (
    <Dialog open={autofixOpen} onOpenChange={setAutofixOpen}>
      <DialogContent className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        {autofixOpen && <AutofixRunner key={repoId} onClose={() => setAutofixOpen(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function AutofixRunner({ onClose }: { onClose: () => void }) {
  const { data, fixed, applyFix } = useRepo()
  const catalog = useMemo(() => buildFixCatalog(data).filter((f) => !fixed.has(f.id)), [data, fixed])
  const [selected, setSelected] = useState<Set<string>>(() => new Set(catalog.filter((f) => f.autoFixable).map((f) => f.id)))
  const [kind, setKind] = useState<'all' | FixKind>('all')
  const [phase, setPhase] = useState<Phase>('select')
  const [states, setStates] = useState<Record<string, ItemState>>({})
  const [log, setLog] = useState<LogLine[]>([])
  const [runList, setRunList] = useState<FixItem[]>([])
  const cancelled = useRef(false)
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => () => void (cancelled.current = true), [])
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [log])

  const visible = catalog.filter((f) => kind === 'all' || f.kind === kind)
  const chosen = catalog.filter((f) => selected.has(f.id))
  const hours = chosen.reduce((s, f) => s + f.hours, 0)
  const fixedCount = Object.values(states).filter((s) => s === 'fixed').length
  const manualCount = Object.values(states).filter((s) => s === 'manual').length
  const doneCount = fixedCount + manualCount

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAllVisible() {
    const allOn = visible.every((f) => selected.has(f.id))
    setSelected((prev) => {
      const next = new Set(prev)
      visible.forEach((f) => (allOn ? next.delete(f.id) : next.add(f.id)))
      return next
    })
  }

  function push(text: string, tone?: LogLine['tone']) {
    const t = new Date().toISOString().slice(11, 19)
    setLog((prev) => [...prev, { t, text, tone }])
  }

  async function run() {
    const list = chosen
    setRunList(list)
    setStates(Object.fromEntries(list.map((f) => [f.id, 'queued' as ItemState])))
    setPhase('running')
    cancelled.current = false
    push(`devintel autofix --repo ${data.repo.org}/${data.repo.name} --items ${list.length}`, 'muted')
    push(`indexing ${data.files.length} files · building patch plan`, 'muted')
    await sleep(500)

    for (const item of list) {
      if (cancelled.current) break
      setStates((s) => ({ ...s, [item.id]: 'patching' }))
      push(`patch  ${item.location}`)
      await sleep(320 + Math.random() * 320)
      if (cancelled.current) break

      if (!item.autoFixable) {
        setStates((s) => ({ ...s, [item.id]: 'manual' }))
        push(`skip   ${item.id} — change spans public API, flagged for manual review`, 'warn')
        continue
      }

      setStates((s) => ({ ...s, [item.id]: 'verifying' }))
      push(`verify typecheck + ${8 + Math.floor(Math.random() * 40)} affected tests`, 'muted')
      await sleep(260 + Math.random() * 260)
      if (cancelled.current) break
      setStates((s) => ({ ...s, [item.id]: 'fixed' }))
      applyFix(item.id)
      push(`ok     ${item.title}`, 'ok')
    }

    if (!cancelled.current) {
      push(`commit devintel/autofix-${data.repo.id} · draft PR opened`, 'ok')
      setPhase('done')
    }
  }

  function stop() {
    cancelled.current = true
    push('aborted by user — completed fixes were kept', 'warn')
    setPhase('done')
  }

  const progress = runList.length ? (doneCount / runList.length) * 100 : 0

  return (
    <>
      <DialogHeader className="gap-1 border-b border-border p-5">
        <DialogTitle className="flex items-center gap-2 font-mono text-base font-normal">
          <Wand2 className="size-4 text-primary" />
          autofix<span className="text-muted-foreground">/{data.repo.name}</span>
        </DialogTitle>
        <DialogDescription className="text-pretty">
          {phase === 'select'
            ? `${catalog.length} fixable findings across security, bug risk and refactoring. Items that touch public APIs are routed to manual review.`
            : `${doneCount}/${runList.length} processed · ${fixedCount} fixed · ${manualCount} need review`}
        </DialogDescription>
      </DialogHeader>

      {phase === 'select' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
            <Segmented
              label="Filter by type"
              value={kind}
              onChange={setKind}
              options={[
                { value: 'all', label: `All ${catalog.length}` },
                { value: 'security', label: 'Security' },
                { value: 'bug', label: 'Bug risk' },
                { value: 'refactor', label: 'Refactor' },
              ]}
            />
            <button type="button" onClick={toggleAllVisible} className="font-mono text-xs text-muted-foreground hover:text-foreground">
              {visible.every((f) => selected.has(f.id)) ? 'deselect visible' : 'select visible'}
            </button>
          </div>
          <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-3" aria-label="Fixes">
            {visible.length === 0 && <li className="py-10 text-center text-sm text-muted-foreground">Nothing left to fix here.</li>}
            {visible.map((f) => (
              <li key={f.id}>
                <label className="flex cursor-pointer items-start gap-3 border-b border-border/60 py-2.5 last:border-0">
                  <Checkbox checked={selected.has(f.id)} onCheckedChange={() => toggle(f.id)} className="mt-0.5" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm">{f.title}</span>
                      {!f.autoFixable && (
                        <span className="shrink-0 rounded border border-warning/40 px-1 font-mono text-[10px] text-warning">manual</span>
                      )}
                    </div>
                    <span className="truncate font-mono text-xs text-muted-foreground">
                      {kindLabel[f.kind].toLowerCase()} · {f.location}
                    </span>
                  </div>
                  <SeverityPill severity={f.severity} />
                </label>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background/50 p-4 px-5">
            <span className="font-mono text-xs text-muted-foreground">
              {chosen.length} selected · ~{hours}h saved
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={run} disabled={chosen.length === 0}>
                <Play />
                Run autofix
              </Button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="h-0.5 w-full bg-secondary" aria-hidden>
            <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <div className="grid min-h-0 flex-1 md:grid-cols-2">
            <ul className="flex max-h-[44dvh] flex-col overflow-y-auto border-b border-border px-5 py-3 md:max-h-none md:border-r md:border-b-0" aria-label="Progress">
              {runList.map((f) => (
                <li key={f.id} className="flex items-center gap-2.5 py-1.5 text-sm">
                  <StateIcon state={states[f.id]} />
                  <span className={cn('truncate', states[f.id] === 'queued' && 'text-muted-foreground')}>{f.title}</span>
                </li>
              ))}
            </ul>
            <div
              ref={logRef}
              role="log"
              aria-live="polite"
              className="max-h-[44dvh] overflow-y-auto bg-background p-4 font-mono text-[11px] leading-relaxed md:max-h-[52dvh]"
            >
              {log.map((l, i) => (
                <div key={i} className="flex gap-3">
                  <span className="shrink-0 text-muted-foreground/60">{l.t}</span>
                  <span
                    className={cn(
                      'break-all',
                      l.tone === 'ok' && 'text-primary',
                      l.tone === 'warn' && 'text-warning',
                      l.tone === 'muted' && 'text-muted-foreground',
                    )}
                  >
                    {l.text}
                  </span>
                </div>
              ))}
              {phase === 'running' && <span className="inline-block h-3 w-1.5 animate-pulse bg-primary align-middle" />}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4 px-5">
            {phase === 'done' ? (
              <span className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                <GitPullRequest className="size-4 text-primary" />
                devintel/autofix-{data.repo.id} · {fixedCount} commits
              </span>
            ) : (
              <span className="font-mono text-xs text-muted-foreground">running…</span>
            )}
            {phase === 'running' ? (
              <Button variant="outline" onClick={stop}>
                <Square />
                Stop
              </Button>
            ) : (
              <Button onClick={onClose}>Done</Button>
            )}
          </div>
        </>
      )}
    </>
  )
}

function StateIcon({ state }: { state?: ItemState }) {
  if (state === 'fixed') return <Check className="size-4 shrink-0 text-primary" aria-label="Fixed" />
  if (state === 'manual') return <Minus className="size-4 shrink-0 text-warning" aria-label="Needs manual review" />
  if (state === 'patching' || state === 'verifying')
    return <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-label="In progress" />
  return <CircleDashed className="size-4 shrink-0 text-muted-foreground" aria-label="Queued" />
}
