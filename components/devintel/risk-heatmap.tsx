'use client'

import { useMemo, useState } from 'react'
import { riskColor, type HeatCell } from '@/lib/devintel-data'
import { cn } from '@/lib/utils'
import { useRepo } from './repo-context'
import { Panel, RiskPill, Segmented } from './primitives'

type Metric = 'risk' | 'churn' | 'complexity'

const metricLabel: Record<Metric, string> = { risk: 'Bug risk', churn: 'Churn', complexity: 'Complexity' }

export function RiskHeatmap() {
  const { data } = useRepo()
  const [metric, setMetric] = useState<Metric>('risk')
  const [hover, setHover] = useState<HeatCell | null>(null)
  const [selected, setSelected] = useState<HeatCell | null>(null)

  const grid = useMemo(() => {
    const byDir = new Map<string, HeatCell[]>()
    data.heatmap.forEach((c) => {
      const arr = byDir.get(c.dir) ?? []
      arr.push(c)
      byDir.set(c.dir, arr)
    })
    return data.dirs.map((dir) => ({ dir, cells: byDir.get(dir) ?? [] }))
  }, [data])

  const active = hover ?? selected
  const activeRow = active ? grid.find((g) => g.dir === active.dir) : null
  const activeFiles = active ? data.files.filter((f) => f.dir === active.dir).slice(0, 3) : []
  const trend =
    activeRow && active
      ? active[metric] - (activeRow.cells[Math.max(0, active.week - 4)]?.[metric] ?? active[metric])
      : 0

  return (
    <Panel
      title="Repository risk heatmap"
      description="Each cell is one module for one week. Hover to inspect, click to pin."
      action={
        <Segmented
          label="Heatmap metric"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'risk', label: 'Risk' },
            { value: 'churn', label: 'Churn' },
            { value: 'complexity', label: 'Complexity' },
          ]}
        />
      }
    >
      <div className="grid gap-5 xl:grid-cols-[1fr_260px]">
        <div className="overflow-x-auto">
          <div className="min-w-[560px]" onMouseLeave={() => setHover(null)}>
            <div role="grid" aria-label={`${metricLabel[metric]} by module and week`} className="flex flex-col gap-1">
              {grid.map((row) => (
                <div role="row" key={row.dir} className="flex items-center gap-2">
                  <div
                    role="rowheader"
                    className={cn(
                      'w-36 shrink-0 truncate font-mono text-xs transition-colors',
                      active?.dir === row.dir ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {row.dir}
                  </div>
                  <div className="grid flex-1 grid-cols-16 gap-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
                    {row.cells.map((cell) => {
                      const isSel = selected?.dir === cell.dir && selected.week === cell.week
                      const dim = active && active.dir !== cell.dir && active.week !== cell.week
                      return (
                        <button
                          role="gridcell"
                          type="button"
                          key={cell.week}
                          aria-label={`${cell.dir}, week ${cell.week + 1}: ${metricLabel[metric]} ${cell[metric]}`}
                          aria-pressed={isSel}
                          onMouseEnter={() => setHover(cell)}
                          onFocus={() => setHover(cell)}
                          onBlur={() => setHover(null)}
                          onClick={() => setSelected(isSel ? null : cell)}
                          className={cn(
                            'aspect-[1.6] rounded-[3px] transition-all duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
                            isSel && 'ring-2 ring-foreground ring-offset-1 ring-offset-card',
                            dim && 'opacity-40',
                          )}
                          style={{ background: riskColor(cell[metric]) }}
                        />
                      )
                    })}
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-2 pt-1">
                <div className="w-36 shrink-0" />
                <div className="flex flex-1 justify-between font-mono text-[10px] text-muted-foreground">
                  <span>16w ago</span>
                  <span>8w ago</span>
                  <span>this week</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-md border border-border bg-background/50 p-4">
          {active ? (
            <>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">
                  Week {active.week + 1} · {selected && !hover ? 'pinned' : 'hovering'}
                </span>
                <span className="truncate font-mono text-sm font-medium">{active.dir}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['risk', 'churn', 'complexity'] as Metric[]).map((m) => (
                  <div key={m} className={cn('flex flex-col gap-1 rounded-md p-2', m === metric ? 'bg-secondary' : '')}>
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{m}</span>
                    <span className="font-mono text-lg tabular-nums">{active[m]}</span>
                  </div>
                ))}
              </div>
              <div className="text-xs text-muted-foreground">
                {metricLabel[metric]}{' '}
                <span className={trend > 0 ? 'text-destructive' : 'text-primary'}>
                  {trend > 0 ? '+' : ''}
                  {trend}
                </span>{' '}
                vs. 4 weeks earlier
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Hotspot files</span>
                {activeFiles.map((f) => (
                  <div key={f.path} className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-xs">{f.path.split('/').pop()}</span>
                    <RiskPill risk={f.risk} />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col justify-center gap-3">
              <p className="text-sm text-muted-foreground text-pretty">
                Hover any cell to see module metrics and its riskiest files.
              </p>
              <Legend />
            </div>
          )}
        </div>
      </div>
    </Panel>
  )
}

function Legend() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-0.5">
        {[5, 20, 30, 45, 55, 65, 78, 90, 99].map((v) => (
          <span key={v} className="h-2.5 flex-1 rounded-[2px]" style={{ background: riskColor(v) }} />
        ))}
      </div>
      <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
        <span>low</span>
        <span>high</span>
      </div>
    </div>
  )
}
