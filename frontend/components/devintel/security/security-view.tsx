'use client'

import { Fragment, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { ChevronRight, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { AlertSeverity, AlertStatus, SecurityAlert } from '@/lib/devintel-data'
import { cn } from '@/lib/utils'
import { useRepo } from '../repo-context'
import { Panel, Segmented, SeverityPill } from '../primitives'

const severityOrder: AlertSeverity[] = ['critical', 'high', 'medium', 'low']
const severityColor: Record<AlertSeverity, string> = {
  critical: 'var(--chart-3)',
  high: 'var(--chart-2)',
  medium: 'var(--chart-1)',
  low: 'var(--chart-4)',
}

const trendConfig = {
  critical: { label: 'Critical', color: 'var(--chart-3)' },
  high: { label: 'High', color: 'var(--chart-2)' },
  medium: { label: 'Medium', color: 'var(--chart-1)' },
  low: { label: 'Low', color: 'var(--chart-4)' },
} satisfies ChartConfig

const categoryConfig = { count: { label: 'Alerts' } } satisfies ChartConfig

export function SecurityView() {
  const { data, fixed } = useRepo()
  const [localAlerts, setAlerts] = useState<SecurityAlert[]>(data.alerts)
  const alerts = useMemo(
    () => localAlerts.map((a) => (fixed.has(`sec:${a.id}`) ? { ...a, status: 'resolved' as const } : a)),
    [localAlerts, fixed],
  )
  const [severity, setSeverity] = useState<AlertSeverity | null>(null)
  const [status, setStatus] = useState<'all' | AlertStatus>('all')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [category, setCategory] = useState<string | null>(null)

  const counts = useMemo(
    () =>
      Object.fromEntries(
        severityOrder.map((s) => [s, alerts.filter((a) => a.severity === s && a.status !== 'resolved').length]),
      ) as Record<AlertSeverity, number>,
    [alerts],
  )

  const categories = useMemo(() => {
    const m = new Map<string, number>()
    alerts.filter((a) => a.status !== 'resolved').forEach((a) => m.set(a.category, (m.get(a.category) ?? 0) + 1))
    return [...m.entries()].map(([name, count], i) => ({ name, count, fill: `var(--chart-${(i % 5) + 1})` }))
  }, [alerts])

  const filtered = alerts
    .filter((a) => !severity || a.severity === severity)
    .filter((a) => status === 'all' || a.status === status)
    .filter((a) => !category || a.category === category)
    .filter((a) => `${a.title} ${a.location} ${a.cve ?? ''} ${a.id}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity) || b.cvss - a.cvss)

  function updateStatus(id: string, next: AlertStatus) {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status: next } : a)))
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {severityOrder.map((s, i) => (
          <button
            key={s}
            type="button"
            aria-pressed={severity === s}
            onClick={() => setSeverity((cur) => (cur === s ? null : s))}
            className={cn(
              'rise flex flex-col gap-3 rounded-lg border bg-card p-4 text-left transition-colors',
              severity === s ? 'border-foreground/60' : 'border-border hover:border-primary/40',
            )}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs capitalize text-muted-foreground">{s} open</span>
              <span className="size-2 rounded-full" style={{ background: severityColor[s] }} aria-hidden />
            </div>
            <span className="font-mono text-2xl font-medium">{counts[s]}</span>
            <span className="text-xs text-muted-foreground">{severity === s ? 'Filtering · click to clear' : 'Click to filter'}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="New alerts per week" description="Stacked by severity">
          <ChartContainer config={trendConfig} className="aspect-auto h-60 w-full">
            <BarChart data={data.alertTrend} margin={{ left: -20, top: 4 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="week" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <ChartTooltip cursor={{ fill: 'var(--accent)' }} content={<ChartTooltipContent />} />
              {(['low', 'medium', 'high', 'critical'] as const).map((s, i) => (
                <Bar
                  key={s}
                  dataKey={s}
                  stackId="s"
                  fill={`var(--color-${s})`}
                  fillOpacity={!severity || severity === s ? 1 : 0.2}
                  radius={i === 3 ? [3, 3, 0, 0] : 0}
                />
              ))}
            </BarChart>
          </ChartContainer>
        </Panel>
        <Panel title="By category" description={category ? `Showing ${category}. Click again to clear.` : 'Click a slice to filter.'}>
          <div className="flex items-center gap-4">
            <ChartContainer config={categoryConfig} className="aspect-square h-40 shrink-0">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="name" />} />
                <Pie
                  data={categories}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={70}
                  paddingAngle={2}
                  className="cursor-pointer"
                  onClick={(d) => {
                    const name = (d as unknown as { name: string }).name
                    setCategory((c) => (c === name ? null : name))
                  }}
                >
                  {categories.map((c) => (
                    <Cell key={c.name} fill={c.fill} fillOpacity={!category || category === c.name ? 1 : 0.25} stroke="var(--card)" />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <ul className="flex flex-1 flex-col gap-1.5">
              {categories.map((c) => (
                <li key={c.name}>
                  <button
                    type="button"
                    onClick={() => setCategory((cur) => (cur === c.name ? null : c.name))}
                    className={cn(
                      'flex w-full items-center gap-2 rounded px-1.5 py-0.5 text-xs hover:bg-accent',
                      category && category !== c.name && 'opacity-50',
                    )}
                  >
                    <span className="size-2 rounded-full" style={{ background: c.fill }} aria-hidden />
                    <span className="flex-1 text-left">{c.name}</span>
                    <span className="font-mono text-muted-foreground">{c.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      </div>

      <Panel
        title="Alerts"
        description={`${filtered.length} shown`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Status filter"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'all', label: 'All' },
                { value: 'open', label: 'Open' },
                { value: 'triaged', label: 'Triaged' },
                { value: 'resolved', label: 'Resolved' },
              ]}
            />
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search CVE, file, title…"
                className="h-8 pl-8 text-xs"
                aria-label="Search alerts"
              />
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8" />
                <TableHead>Alert</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead className="text-right">CVSS</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Detected</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((a) => {
                const open = expanded === a.id
                return (
                  <Fragment key={a.id}>
                    <TableRow
                      className={cn('cursor-pointer', a.status === 'resolved' && 'opacity-55')}
                      onClick={() => setExpanded(open ? null : a.id)}
                      aria-expanded={open}
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && setExpanded(open ? null : a.id)}
                    >
                      <TableCell>
                        <ChevronRight className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-90')} />
                      </TableCell>
                      <TableCell className="max-w-96">
                        <div className="flex flex-col gap-0.5">
                          <span className="truncate text-sm">{a.title}</span>
                          <span className="truncate font-mono text-xs text-muted-foreground">
                            {a.id} · {a.location}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <SeverityPill severity={a.severity} />
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">{a.cvss.toFixed(1)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{a.category}</TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 text-xs capitalize',
                            a.status === 'open' && 'text-foreground',
                            a.status === 'triaged' && 'text-warning',
                            a.status === 'resolved' && 'text-primary',
                          )}
                        >
                          <span className="size-1.5 rounded-full bg-current" aria-hidden />
                          {a.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {a.detectedDaysAgo === 0 ? 'today' : `${a.detectedDaysAgo}d ago`}
                      </TableCell>
                    </TableRow>
                    {open && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell />
                        <TableCell colSpan={6} className="whitespace-normal">
                          <div className="flex flex-col gap-3 py-2 md:flex-row md:items-start md:justify-between">
                            <div className="flex max-w-xl flex-col gap-1.5">
                              {a.cve && <span className="font-mono text-xs text-warning">{a.cve}</span>}
                              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Suggested fix</span>
                              <p className="text-sm leading-relaxed">{a.fix}</p>
                            </div>
                            <div className="flex shrink-0 gap-2">
                              {a.status !== 'triaged' && a.status !== 'resolved' && (
                                <Button size="sm" variant="outline" onClick={() => updateStatus(a.id, 'triaged')}>
                                  Triage
                                </Button>
                              )}
                              {a.status !== 'resolved' ? (
                                <Button size="sm" onClick={() => updateStatus(a.id, 'resolved')}>
                                  Mark resolved
                                </Button>
                              ) : (
                                <Button size="sm" variant="outline" onClick={() => updateStatus(a.id, 'open')}>
                                  Reopen
                                </Button>
                              )}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                    No alerts match these filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </>
  )
}
