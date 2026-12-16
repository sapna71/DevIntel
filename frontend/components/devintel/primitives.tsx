'use client'

import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { riskTone } from '@/lib/devintel-data'

export function Panel({
  title,
  description,
  action,
  className,
  children,
}: {
  title?: string
  description?: string
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn('rise flex flex-col gap-4 rounded-lg border border-border bg-card p-4 md:p-5', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            {title && <h2 className="text-sm font-medium">{title}</h2>}
            {description && <p className="text-xs leading-relaxed text-muted-foreground text-pretty">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function StatCard({
  label,
  value,
  unit,
  delta,
  deltaGood,
  hint,
  children,
  delay = 0,
}: {
  label: string
  value: string | number
  unit?: string
  delta?: number
  deltaGood?: boolean
  hint?: string
  children?: React.ReactNode
  delay?: number
}) {
  const up = (delta ?? 0) >= 0
  return (
    <div
      className="rise flex flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        {delta !== undefined && (
          <span
            className={cn(
              'flex items-center gap-0.5 font-mono text-xs',
              deltaGood ? 'text-primary' : 'text-destructive',
            )}
          >
            {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="font-mono text-2xl font-medium tabular-nums">{value}</span>
        {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
      </div>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-border bg-background p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-[5px] px-2.5 py-1 text-xs font-medium transition-colors',
            value === o.value ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const toneClass = {
  low: 'bg-chart-4/20 text-muted-foreground',
  medium: 'bg-primary/15 text-primary',
  high: 'bg-warning/15 text-warning',
  critical: 'bg-destructive/20 text-destructive',
}

export function RiskPill({ risk }: { risk: number }) {
  const tone = riskTone(risk)
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 font-mono text-xs tabular-nums', toneClass[tone])}>
      {risk}
    </span>
  )
}

export function SeverityPill({ severity }: { severity: 'critical' | 'high' | 'medium' | 'low' }) {
  return (
    <span className={cn('inline-flex rounded px-1.5 py-0.5 text-xs font-medium capitalize', toneClass[severity])}>
      {severity}
    </span>
  )
}

export function Meter({ value, tone = 'primary' }: { value: number; tone?: 'primary' | 'warning' | 'destructive' }) {
  const color = { primary: 'bg-primary', warning: 'bg-warning', destructive: 'bg-destructive' }[tone]
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary" aria-hidden>
      <div className={cn('h-full rounded-full transition-all duration-700', color)} style={{ width: `${value}%` }} />
    </div>
  )
}
