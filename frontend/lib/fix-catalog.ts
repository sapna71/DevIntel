import { riskTone, type AlertSeverity, type RepoData } from './devintel-data'

export type FixKind = 'security' | 'bug' | 'refactor'

export type FixItem = {
  id: string
  kind: FixKind
  title: string
  location: string
  severity: AlertSeverity
  action: string
  hours: number
  autoFixable: boolean
}

const severityRank: Record<AlertSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3 }

export const kindLabel: Record<FixKind, string> = {
  security: 'Security',
  bug: 'Bug risk',
  refactor: 'Refactor',
}

export function buildFixCatalog(data: RepoData): FixItem[] {
  const security: FixItem[] = data.alerts
    .filter((a) => a.status !== 'resolved')
    .map((a) => ({
      id: `sec:${a.id}`,
      kind: 'security',
      title: a.title,
      location: a.location,
      severity: a.severity,
      action: a.fix,
      hours: a.severity === 'critical' ? 3 : a.severity === 'high' ? 2 : 1,
      autoFixable: a.category !== 'Secrets',
    }))

  const bugs: FixItem[] = data.files
    .filter((f) => f.risk >= 60)
    .slice(0, 8)
    .map((f) => ({
      id: `bug:${f.path}`,
      kind: 'bug',
      title: `Harden ${f.path.split('/').pop()}`,
      location: f.path,
      severity: riskTone(f.risk),
      action: `Generate tests for uncovered branches (coverage ${f.coverage}%) and add guards for: ${f.signals[0].toLowerCase()}.`,
      hours: Math.max(1, Math.round(f.complexity / 8)),
      autoFixable: true,
    }))

  const refactors: FixItem[] = data.suggestions.map((s) => ({
    id: `ref:${s.id}`,
    kind: 'refactor',
    title: s.title,
    location: s.file,
    severity: s.impact >= 80 ? 'high' : s.impact >= 60 ? 'medium' : 'low',
    action: s.rationale,
    hours: s.debtHours,
    autoFixable: s.effort !== 'L',
  }))

  return [...security, ...bugs, ...refactors].sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
}
