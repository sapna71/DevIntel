'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { AlertTriangle, ArrowRight, Info, Sparkles } from 'lucide-react'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { cn } from '@/lib/utils'
import { useRepo } from '../repo-context'
import { Meter, Panel, RiskPill, Segmented, StatCard } from '../primitives'
import { RiskHeatmap } from '../risk-heatmap'

const activityConfig = {
  commits: { label: 'Commits', color: 'var(--chart-1)' },
  aiReviews: { label: 'AI reviews', color: 'var(--chart-2)' },
} satisfies ChartConfig

function HealthRing({ value }: { value: number }) {
  const r = 22
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 56 56" className="size-14 -rotate-90" aria-hidden>
      <circle cx="28" cy="28" r={r} fill="none" stroke="var(--secondary)" strokeWidth="5" />
      <circle
        cx="28"
        cy="28"
        r={r}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c - (value / 100) * c}
        className="transition-all duration-1000"
      />
    </svg>
  )
}

export function OverviewView() {
  const { data } = useRepo()
  const [range, setRange] = useState<'14' | '30' | '90'>('30')
  const activity = useMemo(() => data.activity.slice(-Number(range)), [data, range])
  const totals = useMemo(
    () => ({
      commits: activity.reduce((s, d) => s + d.commits, 0),
      additions: activity.reduce((s, d) => s + d.additions, 0),
      deletions: activity.reduce((s, d) => s + d.deletions, 0),
    }),
    [activity],
  )

  return (
    <>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div
          className="rise col-span-2 flex items-center gap-4 rounded-lg border border-border bg-card p-4 xl:col-span-1"
          aria-label={`Health score ${data.stats.health} out of 100`}
        >
          <div className="relative grid place-items-center">
            <HealthRing value={data.stats.health} />
            <span className="absolute font-mono text-sm font-medium">{data.stats.health}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Code health score</span>
            <span className="text-sm font-medium">
              {data.stats.health >= 75 ? 'Healthy' : data.stats.health >= 55 ? 'Needs attention' : 'At risk'}
            </span>
            <span className="text-xs text-muted-foreground">Coverage {data.stats.coverage}%</span>
          </div>
        </div>
        <StatCard label="High-risk files" value={data.stats.highRiskFiles} delta={-8} deltaGood delay={60} hint="Risk score ≥ 70">
          <Meter value={(data.stats.highRiskFiles / data.files.length) * 100} tone="warning" />
        </StatCard>
        <StatCard label="Open security alerts" value={data.stats.openAlerts} delta={12} deltaGood={false} delay={120} hint={`${data.alerts.filter((a) => a.severity === 'critical' && a.status !== 'resolved').length} critical`}>
          <Meter value={(data.stats.openAlerts / data.alerts.length) * 100} tone="destructive" />
        </StatCard>
        <StatCard label="Technical debt" value={data.stats.debtHours} unit="hrs" delta={-14} deltaGood delay={180} hint="Estimated remediation effort">
          <Meter value={Math.min(100, data.stats.debtHours / 6)} />
        </StatCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Commit activity"
          description={`${totals.commits.toLocaleString('en-US')} commits · +${totals.additions.toLocaleString('en-US')} / −${totals.deletions.toLocaleString('en-US')} lines`}
          action={
            <Segmented
              label="Time range"
              value={range}
              onChange={setRange}
              options={[
                { value: '14', label: '14d' },
                { value: '30', label: '30d' },
                { value: '90', label: '90d' },
              ]}
            />
          }
        >
          <ChartContainer config={activityConfig} className="aspect-auto h-64 w-full">
            <AreaChart data={activity} margin={{ left: -20, right: 4, top: 4 }}>
              <defs>
                <linearGradient id="fillCommits" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-commits)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="var(--color-commits)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                minTickGap={28}
                tickFormatter={(v: string) => new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}
              />
              <YAxis tickLine={false} axisLine={false} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(v) => new Date(String(v)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })}
                  />
                }
              />
              <Area dataKey="commits" type="monotone" stroke="var(--color-commits)" strokeWidth={2} fill="url(#fillCommits)" />
              <Area dataKey="aiReviews" type="monotone" stroke="var(--color-aiReviews)" strokeWidth={1.5} strokeDasharray="4 3" fill="transparent" />
            </AreaChart>
          </ChartContainer>
        </Panel>

        <Panel title="AI insights" description="Generated from the latest scan" action={<Sparkles className="size-4 text-primary" />}>
          <ul className="flex flex-col gap-3">
            {data.insights.map((ins) => {
              const Icon = ins.tone === 'info' ? Info : AlertTriangle
              return (
                <li key={ins.title} className="flex gap-3 rounded-md border border-border bg-background/50 p-3">
                  <Icon
                    className={cn(
                      'mt-0.5 size-4 shrink-0',
                      ins.tone === 'danger' && 'text-destructive',
                      ins.tone === 'warning' && 'text-warning',
                      ins.tone === 'info' && 'text-primary',
                    )}
                  />
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-medium">{ins.title}</span>
                    <span className="text-xs leading-relaxed text-muted-foreground">{ins.body}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>

      <RiskHeatmap />

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Hotspot files"
          description="Highest predicted bug risk"
          action={
            <Link href="/bug-risk" className="flex items-center gap-1 text-xs text-primary hover:underline">
              Full analysis <ArrowRight className="size-3" />
            </Link>
          }
        >
          <div className="flex flex-col divide-y divide-border">
            {data.files.slice(0, 6).map((f) => (
              <div key={f.path} className="flex items-center gap-3 py-2.5">
                <RiskPill risk={f.risk} />
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{f.path}</span>
                <span className="hidden w-24 text-xs text-muted-foreground sm:block">{f.owner}</span>
                <div className="hidden w-28 items-center gap-2 md:flex">
                  <Meter value={f.coverage} tone={f.coverage < 50 ? 'destructive' : 'primary'} />
                  <span className="w-8 text-right font-mono text-xs text-muted-foreground">{f.coverage}%</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Language composition">
          <div className="flex h-3 overflow-hidden rounded-full">
            {data.languages.map((l, i) => (
              <div
                key={l.name}
                className="h-full transition-all"
                style={{ width: `${l.share}%`, background: `var(--chart-${(i % 5) + 1})` }}
                title={`${l.name} ${l.share}%`}
              />
            ))}
          </div>
          <ul className="flex flex-col gap-2">
            {data.languages.map((l, i) => (
              <li key={l.name} className="flex items-center gap-2 text-sm">
                <span className="size-2 rounded-full" style={{ background: `var(--chart-${(i % 5) + 1})` }} aria-hidden />
                <span className="flex-1">{l.name}</span>
                <span className="font-mono text-xs text-muted-foreground">{l.share}%</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  )
}
