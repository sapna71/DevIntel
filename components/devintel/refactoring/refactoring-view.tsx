'use client'

import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts'
import { Check, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import type { Suggestion } from '@/lib/devintel-data'
import { cn } from '@/lib/utils'
import { useRepo } from '../repo-context'
import { Meter, Panel, Segmented, StatCard } from '../primitives'

type Decision = 'accepted' | 'dismissed'
const debtConfig = { hours: { label: 'Debt hours', color: 'var(--chart-1)' } } satisfies ChartConfig

export function RefactoringView() {
  const { data, fixed } = useRepo()
  const [localDecisions, setDecisions] = useState<Record<string, Decision>>({})
  const decisions = useMemo(() => {
    const merged: Record<string, Decision> = { ...localDecisions }
    data.suggestions.forEach((s) => {
      if (fixed.has(`ref:${s.id}`)) merged[s.id] = 'accepted'
    })
    return merged
  }, [localDecisions, fixed, data])
  const [type, setType] = useState<string | null>(null)
  const [sort, setSort] = useState<'impact' | 'confidence' | 'debt'>('impact')
  const [view, setView] = useState<'pending' | 'accepted' | 'dismissed'>('pending')
  const [selectedId, setSelectedId] = useState<string | null>(data.suggestions[0]?.id ?? null)

  const byType = useMemo(() => {
    const m = new Map<string, number>()
    data.suggestions.forEach((s) => m.set(s.type, (m.get(s.type) ?? 0) + s.debtHours))
    return [...m.entries()].map(([name, hours]) => ({ name, hours })).sort((a, b) => b.hours - a.hours)
  }, [data])

  const list = data.suggestions
    .filter((s) => (view === 'pending' ? !decisions[s.id] : decisions[s.id] === view))
    .filter((s) => !type || s.type === type)
    .sort((a, b) =>
      sort === 'impact' ? b.impact - a.impact : sort === 'confidence' ? b.confidence - a.confidence : b.debtHours - a.debtHours,
    )

  const selected = data.suggestions.find((s) => s.id === selectedId) ?? list[0] ?? null
  const accepted = data.suggestions.filter((s) => decisions[s.id] === 'accepted')
  const savedHours = accepted.reduce((s, x) => s + x.debtHours, 0)
  const totalHours = data.suggestions.reduce((s, x) => s + x.debtHours, 0)

  function decide(s: Suggestion, d: Decision) {
    setDecisions((prev) => ({ ...prev, [s.id]: d }))
    const next = list.find((x) => x.id !== s.id)
    setSelectedId(next?.id ?? null)
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Suggestions" value={data.suggestions.length} hint={`${data.suggestions.length - Object.keys(decisions).length} awaiting review`} />
        <StatCard label="Addressable debt" value={totalHours} unit="hrs" delay={60} />
        <StatCard label="Debt recovered" value={savedHours} unit="hrs" delay={120}>
          <Meter value={totalHours ? (savedHours / totalHours) * 100 : 0} />
        </StatCard>
        <StatCard
          label="Avg. confidence"
          value={Math.round(data.suggestions.reduce((s, x) => s + x.confidence, 0) / Math.max(1, data.suggestions.length))}
          unit="%"
          delay={180}
        />
      </div>

      <Panel title="Debt by refactor type" description={type ? `Showing ${type}. Click again to clear.` : 'Click a bar to filter suggestions.'}>
        <ChartContainer config={debtConfig} className="aspect-auto h-44 w-full">
          <BarChart data={byType} margin={{ left: -20, top: 4 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} fontSize={11} />
            <YAxis tickLine={false} axisLine={false} />
            <ChartTooltip cursor={{ fill: 'var(--accent)' }} content={<ChartTooltipContent hideIndicator />} />
            <Bar
              dataKey="hours"
              radius={4}
              className="cursor-pointer"
              onClick={(d) => {
                const name = (d as unknown as { name: string }).name
                setType((t) => (t === name ? null : name))
              }}
            >
              {byType.map((b) => (
                <Cell key={b.name} fill="var(--color-hours)" fillOpacity={!type || type === b.name ? 1 : 0.25} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
        <Panel
          title="Queue"
          action={
            <Segmented
              label="Sort by"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'impact', label: 'Impact' },
                { value: 'confidence', label: 'Confidence' },
                { value: 'debt', label: 'Debt' },
              ]}
            />
          }
        >
          <Segmented
            label="Review state"
            value={view}
            onChange={setView}
            options={[
              { value: 'pending', label: 'Pending' },
              { value: 'accepted', label: `Accepted (${accepted.length})` },
              { value: 'dismissed', label: 'Dismissed' },
            ]}
          />
          <ul className="flex max-h-[560px] flex-col gap-2 overflow-y-auto pr-1">
            {list.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  aria-pressed={selected?.id === s.id}
                  className={cn(
                    'flex w-full flex-col gap-2 rounded-md border p-3 text-left transition-colors',
                    selected?.id === s.id ? 'border-primary/60 bg-primary/5' : 'border-border hover:bg-accent/50',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium leading-snug">{s.title}</span>
                    <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px]">{s.effort}</span>
                  </div>
                  <span className="truncate font-mono text-xs text-muted-foreground">{s.file}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-muted-foreground">impact</span>
                    <Meter value={s.impact} />
                    <span className="font-mono text-xs">{s.impact}</span>
                  </div>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">Nothing here yet.</li>}
          </ul>
        </Panel>

        <Panel title={selected?.title ?? 'Suggestion'} description={selected ? `${selected.type} · ${selected.file}` : undefined}>
          {selected ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                {[
                  ['Impact', `${selected.impact}/100`],
                  ['Confidence', `${selected.confidence}%`],
                  ['Effort', selected.effort],
                  ['Debt saved', `${selected.debtHours}h`],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-0.5 rounded-md bg-secondary px-3 py-2">
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{k}</span>
                    <span className="font-mono text-sm">{v}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-3 rounded-md border border-border bg-background/50 p-3">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
                <p className="text-sm leading-relaxed">{selected.rationale}</p>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <CodeBlock label="Before" code={selected.before} tone="remove" />
                <CodeBlock label="After" code={selected.after} tone="add" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {decisions[selected.id] ? (
                  <>
                    <span className="text-sm capitalize text-muted-foreground">{decisions[selected.id]}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setDecisions((d) => {
                          const { [selected.id]: _removed, ...rest } = d
                          return rest
                        })
                      }
                    >
                      Undo
                    </Button>
                  </>
                ) : (
                  <>
                    <Button size="sm" onClick={() => decide(selected, 'accepted')}>
                      <Check /> Accept & open PR
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => decide(selected, 'dismissed')}>
                      <X /> Dismiss
                    </Button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">All suggestions reviewed.</p>
          )}
        </Panel>
      </div>
    </>
  )
}

function CodeBlock({ label, code, tone }: { label: string; code: string; tone: 'add' | 'remove' }) {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border">
      <div
        className={cn(
          'flex items-center gap-2 border-b border-border px-3 py-1.5 text-xs',
          tone === 'add' ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive',
        )}
      >
        <span className="font-mono">{tone === 'add' ? '+' : '−'}</span>
        {label}
      </div>
      <pre className="overflow-x-auto bg-background/70 p-3 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}
