'use client'

import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from 'recharts'
import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { riskColor, type FileMetric } from '@/lib/devintel-data'
import { cn } from '@/lib/utils'
import { useRepo } from '../repo-context'
import { Meter, Panel, RiskPill, StatCard } from '../primitives'

const buckets = [
  { key: '0–24', min: 0, max: 24, color: 'var(--chart-4)' },
  { key: '25–49', min: 25, max: 49, color: 'var(--chart-1)' },
  { key: '50–74', min: 50, max: 74, color: 'var(--chart-2)' },
  { key: '75–100', min: 75, max: 100, color: 'var(--chart-3)' },
]

const distConfig = { files: { label: 'Files', color: 'var(--chart-1)' } } satisfies ChartConfig
const scatterConfig = { file: { label: 'File', color: 'var(--chart-1)' } } satisfies ChartConfig

type SortKey = 'risk' | 'complexity' | 'churn' | 'coverage' | 'predictedBugs'

export function BugRiskView() {
  const { data } = useRepo()
  const [query, setQuery] = useState('')
  const [bucket, setBucket] = useState<string | null>(null)
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'risk', dir: 'desc' })
  const [selected, setSelected] = useState<FileMetric | null>(null)
  const [hoverPath, setHoverPath] = useState<string | null>(null)

  const distribution = useMemo(
    () => buckets.map((b) => ({ ...b, files: data.files.filter((f) => f.risk >= b.min && f.risk <= b.max).length })),
    [data],
  )

  const rows = useMemo(() => {
    const b = buckets.find((x) => x.key === bucket)
    return data.files
      .filter((f) => f.path.toLowerCase().includes(query.toLowerCase()))
      .filter((f) => !b || (f.risk >= b.min && f.risk <= b.max))
      .sort((a, z) => (sort.dir === 'desc' ? z[sort.key] - a[sort.key] : a[sort.key] - z[sort.key]))
  }, [data, query, bucket, sort])

  const totalBugs = data.files.reduce((s, f) => s + f.predictedBugs, 0)

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }))
  }

  const SortHead = ({ k, label }: { k: SortKey; label: string }) => (
    <TableHead className="text-right">
      <button
        type="button"
        onClick={() => toggleSort(k)}
        className={cn('inline-flex items-center gap-1 hover:text-foreground', sort.key === k && 'text-foreground')}
      >
        {label}
        {sort.key === k && (sort.dir === 'desc' ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
      </button>
    </TableHead>
  )

  return (
    <>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Average risk score" value={data.stats.avgRisk} unit="/100" delta={-5} deltaGood />
        <StatCard label="Predicted bugs (next sprint)" value={totalBugs} delta={9} deltaGood={false} delay={60} />
        <StatCard label="High-risk files" value={data.stats.highRiskFiles} unit={`of ${data.files.length}`} delay={120} />
        <StatCard label="Model precision" value="87.4" unit="%" hint="Validated on last 200 incidents" delay={180} />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Panel
          className="xl:col-span-2"
          title="Risk distribution"
          description={bucket ? `Filtering table to risk ${bucket}. Click again to clear.` : 'Click a bar to filter the file table.'}
        >
          <ChartContainer config={distConfig} className="aspect-auto h-64 w-full">
            <BarChart data={distribution} margin={{ left: -20, top: 4 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="key" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <ChartTooltip cursor={{ fill: 'var(--accent)' }} content={<ChartTooltipContent hideIndicator />} />
              <Bar
                dataKey="files"
                radius={4}
                className="cursor-pointer"
                onClick={(d) => {
                  const key = (d as unknown as { key: string }).key
                  setBucket((b) => (b === key ? null : key))
                }}
              >
                {distribution.map((d) => (
                  <Cell key={d.key} fill={d.color} fillOpacity={!bucket || bucket === d.key ? 1 : 0.25} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </Panel>

        <Panel className="xl:col-span-3" title="Complexity vs. churn" description="Bubble size is lines of code. Top-right is where bugs live. Click a bubble for details.">
          <ChartContainer config={scatterConfig} className="aspect-auto h-64 w-full">
            <ScatterChart margin={{ left: -10, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" dataKey="complexity" name="Complexity" tickLine={false} axisLine={false} domain={[0, 50]} />
              <YAxis type="number" dataKey="churn" name="Churn" tickLine={false} axisLine={false} domain={[0, 100]} />
              <ZAxis type="number" dataKey="loc" range={[40, 420]} />
              <ChartTooltip
                cursor={{ strokeDasharray: '3 3' }}
                content={({ payload }) => {
                  const f = payload?.[0]?.payload as FileMetric | undefined
                  if (!f) return null
                  return (
                    <div className="flex flex-col gap-1 rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                      <span className="font-mono font-medium">{f.path}</span>
                      <span className="text-muted-foreground">
                        risk {f.risk} · complexity {f.complexity} · churn {f.churn} · {f.loc} loc
                      </span>
                    </div>
                  )
                }}
              />
              <Scatter data={data.files} className="cursor-pointer" onClick={(d) => setSelected(d as unknown as FileMetric)}>
                {data.files.map((f) => (
                  <Cell
                    key={f.path}
                    fill={riskColor(f.risk)}
                    stroke={hoverPath === f.path ? 'var(--foreground)' : 'transparent'}
                    strokeWidth={2}
                  />
                ))}
              </Scatter>
            </ScatterChart>
          </ChartContainer>
        </Panel>
      </div>

      <Panel
        title="File risk register"
        description={`${rows.length} files`}
        action={
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by path…"
              className="h-8 pl-8 font-mono text-xs"
              aria-label="Filter files by path"
            />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File</TableHead>
                <SortHead k="risk" label="Risk" />
                <SortHead k="complexity" label="Complexity" />
                <SortHead k="churn" label="Churn" />
                <SortHead k="coverage" label="Coverage" />
                <SortHead k="predictedBugs" label="Pred. bugs" />
                <TableHead>Owner</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((f) => (
                <TableRow
                  key={f.path}
                  className="cursor-pointer"
                  onClick={() => setSelected(f)}
                  onMouseEnter={() => setHoverPath(f.path)}
                  onMouseLeave={() => setHoverPath(null)}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setSelected(f)}
                >
                  <TableCell className="max-w-72 truncate font-mono text-xs">{f.path}</TableCell>
                  <TableCell className="text-right">
                    <RiskPill risk={f.risk} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{f.complexity}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{f.churn}</TableCell>
                  <TableCell className={cn('text-right font-mono text-xs', f.coverage < 50 && 'text-destructive')}>{f.coverage}%</TableCell>
                  <TableCell className="text-right font-mono text-xs">{f.predictedBugs}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{f.owner}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                    No files match the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Panel>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full gap-0 sm:max-w-md">
          {selected && (
            <>
              <SheetHeader className="border-b border-border">
                <SheetTitle className="break-all font-mono text-sm">{selected.path}</SheetTitle>
                <SheetDescription>
                  Owned by {selected.owner} · changed {selected.lastChanged}d ago · {selected.loc} lines
                </SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-6 overflow-y-auto p-4">
                <div className="flex items-end justify-between">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-muted-foreground">Bug risk</span>
                    <span className="font-mono text-4xl font-medium" style={{ color: riskColor(Math.max(selected.risk, 60)) }}>
                      {selected.risk}
                    </span>
                  </div>
                  <span className="text-sm text-muted-foreground">{selected.predictedBugs} predicted bugs</span>
                </div>
                <div className="flex flex-col gap-3">
                  {(
                    [
                      ['Complexity', selected.complexity * 2, `${selected.complexity}`],
                      ['Churn', selected.churn, `${selected.churn}`],
                      ['Test coverage', selected.coverage, `${selected.coverage}%`],
                    ] as const
                  ).map(([label, pct, text]) => (
                    <div key={label} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{label}</span>
                        <span className="font-mono">{text}</span>
                      </div>
                      <Meter value={Math.min(100, pct)} tone={label === 'Test coverage' ? 'primary' : pct > 60 ? 'destructive' : 'warning'} />
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Contributing signals</span>
                  <ul className="flex flex-col gap-2">
                    {selected.signals.map((s) => (
                      <li key={s} className="rounded-md border border-border bg-background/50 px-3 py-2 text-sm">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm leading-relaxed">
                  <span className="font-medium text-primary">Recommendation: </span>
                  Add targeted tests for the {selected.complexity > 25 ? 'most complex branches' : 'recently changed lines'} and request a
                  second reviewer for changes to this file until risk drops below 50.
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
