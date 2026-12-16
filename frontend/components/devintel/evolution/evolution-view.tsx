'use client'

import { useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, Brush, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { useRepo } from '../repo-context'
import { Meter, Panel, StatCard } from '../primitives'

const churnConfig = {
  additions: { label: 'Additions', color: 'var(--chart-1)' },
  deletions: { label: 'Deletions', color: 'var(--chart-3)' },
} satisfies ChartConfig

const qualityConfig = {
  coverage: { label: 'Coverage %', color: 'var(--chart-1)' },
  complexity: { label: 'Avg complexity', color: 'var(--chart-2)' },
  debt: { label: 'Debt (hrs)', color: 'var(--chart-3)' },
} satisfies ChartConfig

const locConfig = { loc: { label: 'Lines of code', color: 'var(--chart-5)' } } satisfies ChartConfig
const contribConfig = {
  additions: { label: 'Additions', color: 'var(--chart-1)' },
  deletions: { label: 'Deletions', color: 'var(--chart-4)' },
} satisfies ChartConfig

type Series = keyof typeof qualityConfig

export function EvolutionView() {
  const { data } = useRepo()
  const [visible, setVisible] = useState<Record<Series, boolean>>({ coverage: true, complexity: true, debt: true })

  const weekly = useMemo(() => {
    const out: { week: string; additions: number; deletions: number }[] = []
    for (let i = 0; i < data.activity.length; i += 7) {
      const chunk = data.activity.slice(i, i + 7)
      out.push({
        week: new Date(chunk[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
        additions: chunk.reduce((s, d) => s + d.additions, 0),
        deletions: -chunk.reduce((s, d) => s + d.deletions, 0),
      })
    }
    return out
  }, [data])

  const first = data.evolution[0]
  const last = data.evolution[data.evolution.length - 1]

  return (
    <>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Lines of code" value={`${(last.loc / 1000).toFixed(1)}k`} delta={Math.round(((last.loc - first.loc) / first.loc) * 100)} deltaGood />
        <StatCard label="Test coverage" value={last.coverage} unit="%" delta={last.coverage - first.coverage} deltaGood delay={60} />
        <StatCard label="Avg cyclomatic complexity" value={last.complexity} delta={Math.round(((last.complexity - first.complexity) / first.complexity) * 100)} deltaGood delay={120} />
        <StatCard label="Commits (30d)" value={data.stats.commits30} delay={180} hint={`${data.contributors.length} active contributors`} />
      </div>

      <Tabs defaultValue="growth" className="gap-4">
        <TabsList>
          <TabsTrigger value="growth">Growth & churn</TabsTrigger>
          <TabsTrigger value="quality">Quality trends</TabsTrigger>
          <TabsTrigger value="people">Contributors</TabsTrigger>
        </TabsList>

        <TabsContent value="growth" className="flex flex-col gap-4">
          <Panel title="Codebase size" description="Drag the handles below the chart to zoom into a period.">
            <ChartContainer config={locConfig} className="aspect-auto h-72 w-full">
              <AreaChart data={data.evolution} margin={{ left: 0, right: 8, top: 4 }}>
                <defs>
                  <linearGradient id="fillLoc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-loc)" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="var(--color-loc)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} domain={['dataMin - 4000', 'auto']} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area dataKey="loc" type="monotone" stroke="var(--color-loc)" strokeWidth={2} fill="url(#fillLoc)" />
                <Brush dataKey="month" height={22} stroke="var(--primary)" fill="var(--card)" travellerWidth={8} />
              </AreaChart>
            </ChartContainer>
          </Panel>
          <Panel title="Weekly line churn" description="Additions above the axis, deletions below.">
            <ChartContainer config={churnConfig} className="aspect-auto h-64 w-full">
              <BarChart data={weekly} stackOffset="sign" margin={{ left: 0, right: 8, top: 4 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="week" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                <ChartTooltip cursor={{ fill: 'var(--accent)' }} content={<ChartTooltipContent />} />
                <Bar dataKey="additions" stackId="a" fill="var(--color-additions)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="deletions" stackId="a" fill="var(--color-deletions)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </Panel>
        </TabsContent>

        <TabsContent value="quality">
          <Panel
            title="Quality over time"
            description="Toggle series to compare."
            action={
              <div className="flex flex-wrap gap-2">
                {(Object.keys(qualityConfig) as Series[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={visible[k]}
                    onClick={() => setVisible((v) => ({ ...v, [k]: !v[k] }))}
                    className={cn(
                      'flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-opacity',
                      visible[k] ? 'border-border' : 'border-dashed border-border opacity-50',
                    )}
                  >
                    <span className="size-2 rounded-full" style={{ background: qualityConfig[k].color }} aria-hidden />
                    {qualityConfig[k].label}
                  </button>
                ))}
              </div>
            }
          >
            <ChartContainer config={qualityConfig} className="aspect-auto h-80 w-full">
              <LineChart data={data.evolution} margin={{ left: 0, right: 0, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" tickLine={false} axisLine={false} />
                <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
                {visible.coverage && <Line yAxisId="left" dataKey="coverage" stroke="var(--color-coverage)" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />}
                {visible.complexity && <Line yAxisId="left" dataKey="complexity" stroke="var(--color-complexity)" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />}
                {visible.debt && <Line yAxisId="right" dataKey="debt" stroke="var(--color-debt)" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 5 }} />}
              </LineChart>
            </ChartContainer>
          </Panel>
        </TabsContent>

        <TabsContent value="people" className="grid gap-4 xl:grid-cols-2">
          <Panel title="Lines changed by contributor">
            <ChartContainer config={contribConfig} className="aspect-auto h-72 w-full">
              <BarChart data={data.contributors} layout="vertical" margin={{ left: 10, right: 8 }}>
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={84} />
                <ChartTooltip cursor={{ fill: 'var(--accent)' }} content={<ChartTooltipContent />} />
                <Bar dataKey="additions" stackId="c" fill="var(--color-additions)" />
                <Bar dataKey="deletions" stackId="c" fill="var(--color-deletions)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ChartContainer>
          </Panel>
          <Panel title="Ownership" description="Bus factor risk rises when one person owns more than 40%.">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contributor</TableHead>
                  <TableHead>Focus area</TableHead>
                  <TableHead className="text-right">Commits</TableHead>
                  <TableHead className="w-32">Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.contributors.map((c) => (
                  <TableRow key={c.name}>
                    <TableCell className="text-sm">{c.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{c.focus}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{c.commits}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Meter value={c.ownership} tone={c.ownership > 40 ? 'warning' : 'primary'} />
                        <span className="w-8 font-mono text-xs text-muted-foreground">{c.ownership}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        </TabsContent>
      </Tabs>
    </>
  )
}
