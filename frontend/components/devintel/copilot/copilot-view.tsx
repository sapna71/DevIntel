'use client'

import { useMemo, useState } from 'react'
import { Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { buildFixCatalog, kindLabel, type FixItem, type FixKind } from '@/lib/fix-catalog'
import { cn } from '@/lib/utils'
import { useRepo } from '../repo-context'
import { Segmented, SeverityPill } from '../primitives'
import { CopilotChat } from './copilot-chat'

export function CopilotView() {
  const { data, fixed, setAutofixOpen } = useRepo()
  const [kind, setKind] = useState<'all' | FixKind>('all')
  const [pending, setPending] = useState<string | null>(null)
  const catalog = useMemo(() => buildFixCatalog(data), [data])
  const open = catalog.filter((f) => !fixed.has(f.id))
  const list = catalog.filter((f) => kind === 'all' || f.kind === kind)

  function ask(f: FixItem) {
    setPending(`How do I fix [${f.id}] "${f.title}" in ${f.location}? Give me the patch and how to verify it.`)
  }

  return (
    <div className="grid min-h-0 flex-1 gap-4 lg:h-[calc(100dvh-7rem)] lg:grid-cols-[minmax(300px,360px)_1fr]">
      <section aria-label="Fix suggestions" className="rise flex min-h-0 flex-col rounded-lg border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <h2 className="text-sm font-medium">Suggested fixes</h2>
              <span className="font-mono text-xs text-muted-foreground">
                {open.length} open · {catalog.length - open.length} fixed
              </span>
            </div>
            <Button size="sm" onClick={() => setAutofixOpen(true)} disabled={open.length === 0}>
              <Wand2 />
              Autofix all
            </Button>
          </div>
          <Segmented
            label="Filter suggestions"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'all', label: 'All' },
              { value: 'security', label: 'Security' },
              { value: 'bug', label: 'Bugs' },
              { value: 'refactor', label: 'Refactor' },
            ]}
          />
        </div>
        <ul className="flex max-h-80 min-h-0 flex-1 flex-col overflow-y-auto p-2 lg:max-h-none">
          {list.map((f) => {
            const done = fixed.has(f.id)
            return (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => ask(f)}
                  className={cn(
                    'flex w-full flex-col gap-1 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-secondary',
                    done && 'opacity-50',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('truncate text-sm', done && 'line-through')}>{f.title}</span>
                    {done ? (
                      <span className="font-mono text-[10px] text-primary">fixed</span>
                    ) : (
                      <SeverityPill severity={f.severity} />
                    )}
                  </div>
                  <span className="truncate font-mono text-[11px] text-muted-foreground">
                    {kindLabel[f.kind].toLowerCase()} · {f.location}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      <CopilotChat pending={pending} onPendingSent={() => setPending(null)} />
    </div>
  )
}
