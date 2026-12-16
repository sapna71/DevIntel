export type Repo = {
  id: string
  name: string
  org: string
  language: string
  branch: string
}

export const repos: Repo[] = [
  { id: 'atlas-api', name: 'atlas-api', org: 'northwind', language: 'TypeScript', branch: 'main' },
  { id: 'ledger-core', name: 'ledger-core', org: 'northwind', language: 'Go', branch: 'main' },
  { id: 'vision-pipeline', name: 'vision-pipeline', org: 'northwind-ml', language: 'Python', branch: 'develop' },
  { id: 'mobile-shell', name: 'mobile-shell', org: 'northwind', language: 'Kotlin', branch: 'release/4.2' },
]

function hashSeed(input: string) {
  let h = 1779033703 ^ input.length
  for (let i = 0; i < input.length; i++) {
    h = Math.imul(h ^ input.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return h >>> 0
}

function createRng(seed: string) {
  let a = hashSeed(seed)
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

const extByLang: Record<string, string> = {
  TypeScript: 'ts',
  Go: 'go',
  Python: 'py',
  Kotlin: 'kt',
}

const dirsByLang: Record<string, string[]> = {
  TypeScript: ['src/auth', 'src/billing', 'src/api/routes', 'src/db', 'src/workers', 'src/cache', 'src/webhooks', 'src/lib'],
  Go: ['internal/ledger', 'internal/txn', 'pkg/rpc', 'internal/store', 'cmd/reconciler', 'pkg/crypto', 'internal/audit', 'pkg/metrics'],
  Python: ['pipeline/ingest', 'pipeline/train', 'models/detector', 'serving/api', 'features/store', 'utils/io', 'eval/metrics', 'scheduler'],
  Kotlin: ['app/ui/home', 'app/ui/checkout', 'core/network', 'core/storage', 'feature/auth', 'feature/sync', 'core/analytics', 'app/di'],
}

const fileStems = ['handler', 'service', 'session', 'validator', 'client', 'mapper', 'retry', 'index', 'schema', 'queue', 'resolver', 'policy']
const owners = ['m.okafor', 'j.lindqvist', 'a.ramirez', 's.chen', 'p.nair', 'd.kowalski']

export type FileMetric = {
  path: string
  dir: string
  loc: number
  churn: number
  complexity: number
  coverage: number
  risk: number
  predictedBugs: number
  owner: string
  lastChanged: number
  signals: string[]
}

export type HeatCell = { dir: string; week: number; risk: number; churn: number; complexity: number }

export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low'
export type AlertStatus = 'open' | 'triaged' | 'resolved'
export type SecurityAlert = {
  id: string
  title: string
  severity: AlertSeverity
  category: string
  location: string
  cve?: string
  cvss: number
  detectedDaysAgo: number
  status: AlertStatus
  fix: string
}

export type DepNode = {
  id: string
  name: string
  kind: 'root' | 'internal' | 'external'
  version: string
  latest: string
  vulns: number
  size: number
}
export type DepEdge = { source: string; target: string }

export type Suggestion = {
  id: string
  title: string
  type: string
  file: string
  impact: number
  effort: 'S' | 'M' | 'L'
  confidence: number
  debtHours: number
  rationale: string
  before: string
  after: string
}

const signalPool = [
  'High churn in last 14 days',
  'Cyclomatic complexity above 25',
  'Low test coverage on changed lines',
  'Many distinct authors',
  'Recent revert detected',
  'Nested async error handling',
  'Large function (> 120 lines)',
  'Touches shared mutable state',
]

const alertTemplates: Omit<SecurityAlert, 'id' | 'severity' | 'cvss' | 'detectedDaysAgo' | 'status' | 'location'>[] = [
  { title: 'Prototype pollution in deep merge utility', category: 'Dependency', cve: 'CVE-2026-31412', fix: 'Upgrade lodash.merge to 4.6.3 or replace with structuredClone + spread.' },
  { title: 'Hardcoded API token in config fixture', category: 'Secret', fix: 'Rotate the token, move it to environment config, and add the path to the secret scanner allowlist.' },
  { title: 'SQL query built from string concatenation', category: 'Injection', fix: 'Use parameterized queries via the existing query builder instead of template strings.' },
  { title: 'Reflected input rendered without encoding', category: 'XSS', fix: 'Encode output with the templating helper or render via text nodes only.' },
  { title: 'JWT verification accepts "none" algorithm', category: 'Auth', fix: 'Pin allowed algorithms to ["RS256"] in the verifier options.' },
  { title: 'Regular expression vulnerable to ReDoS', category: 'Dependency', cve: 'CVE-2026-28870', fix: 'Upgrade semver-parse to 2.1.4 which bounds backtracking.' },
  { title: 'Outbound request URL derived from user input', category: 'SSRF', fix: 'Validate the destination against an allowlist of hosts before issuing the request.' },
  { title: 'Weak hash used for password reset tokens', category: 'Crypto', fix: 'Generate tokens with a CSPRNG and store SHA-256 digests only.' },
  { title: 'Permissive CORS policy with credentials', category: 'Config', fix: 'Restrict Access-Control-Allow-Origin to known first-party origins.' },
  { title: 'Path traversal in archive extraction', category: 'Dependency', cve: 'CVE-2026-19044', fix: 'Upgrade tar-stream to 3.2.1 and reject entries containing "..".' },
  { title: 'Missing rate limit on login endpoint', category: 'Auth', fix: 'Apply the shared sliding-window limiter to the authentication route.' },
  { title: 'Debug endpoint exposed in production build', category: 'Config', fix: 'Gate the route behind the internal feature flag and strip it from release builds.' },
  { title: 'Unsafe deserialization of cached payloads', category: 'Injection', fix: 'Switch to a schema-validated JSON decoder for cache reads.' },
  { title: 'Session cookie missing Secure attribute', category: 'Config', fix: 'Set Secure and SameSite=Lax on the session cookie in all environments.' },
]

const suggestionTemplates: Omit<Suggestion, 'id' | 'file' | 'impact' | 'confidence' | 'debtHours'>[] = [
  {
    title: 'Extract retry policy into a reusable helper',
    type: 'Extract function',
    effort: 'S',
    rationale: 'The same exponential backoff loop is implemented in 4 call sites with subtle differences in jitter.',
    before: `for (let i = 0; i < 5; i++) {\n  try {\n    return await client.send(req)\n  } catch (err) {\n    await sleep(2 ** i * 100)\n  }\n}\nthrow new Error('failed')`,
    after: `return withRetry(() => client.send(req), {\n  attempts: 5,\n  backoff: 'exponential',\n  jitter: true,\n})`,
  },
  {
    title: 'Replace nested conditionals with guard clauses',
    type: 'Simplify conditional',
    effort: 'S',
    rationale: 'Four levels of nesting push the happy path off-screen and raise cyclomatic complexity to 31.',
    before: `if (user) {\n  if (user.active) {\n    if (plan.valid) {\n      return charge(user, plan)\n    }\n  }\n}\nreturn null`,
    after: `if (!user?.active) return null\nif (!plan.valid) return null\nreturn charge(user, plan)`,
  },
  {
    title: 'Deduplicate request validation schemas',
    type: 'Remove duplication',
    effort: 'M',
    rationale: 'Three route handlers define near-identical payload schemas that have already drifted apart.',
    before: `const createSchema = z.object({ email: z.string(), name: z.string() })\nconst updateSchema = z.object({ email: z.string(), name: z.string().optional() })`,
    after: `const baseSchema = z.object({ email: z.string().email(), name: z.string() })\nconst createSchema = baseSchema\nconst updateSchema = baseSchema.partial({ name: true })`,
  },
  {
    title: 'Split god module into focused services',
    type: 'Decompose module',
    effort: 'L',
    rationale: 'This file owns persistence, notifications and pricing. Changes here touch 62% of recent incidents.',
    before: `export class AccountManager {\n  save() {}\n  notify() {}\n  computePrice() {}\n  syncLedger() {}\n}`,
    after: `export class AccountRepository { save() {} }\nexport class AccountNotifier { notify() {} }\nexport class PricingService { computePrice() {} }`,
  },
  {
    title: 'Introduce typed result instead of thrown strings',
    type: 'Improve typing',
    effort: 'M',
    rationale: 'Callers catch untyped strings and lose error context, causing 3 of the last 10 production bugs.',
    before: `if (!row) throw 'not found'\nreturn row`,
    after: `if (!row) return { ok: false, error: new NotFoundError(id) }\nreturn { ok: true, value: row }`,
  },
  {
    title: 'Memoize expensive permission lookup',
    type: 'Performance',
    effort: 'S',
    rationale: 'The permission resolver is called 140x per request with identical arguments.',
    before: `function canAccess(user, resource) {\n  return loadPolicies(user).some(p => p.allows(resource))\n}`,
    after: `const policiesFor = memoize(loadPolicies, { ttl: 30_000 })\nfunction canAccess(user, resource) {\n  return policiesFor(user).some(p => p.allows(resource))\n}`,
  },
  {
    title: 'Remove dead feature flag branches',
    type: 'Dead code',
    effort: 'S',
    rationale: 'Flag "legacy_checkout" has been 100% off for 9 months; 380 lines are unreachable.',
    before: `if (flags.legacy_checkout) {\n  return renderLegacyCheckout()\n}\nreturn renderCheckout()`,
    after: `return renderCheckout()`,
  },
  {
    title: 'Replace callback chain with async pipeline',
    type: 'Modernize',
    effort: 'M',
    rationale: 'Callback nesting obscures error propagation; two paths silently swallow failures.',
    before: `read(path, (err, data) => {\n  parse(data, (err, doc) => {\n    save(doc, done)\n  })\n})`,
    after: `const data = await read(path)\nconst doc = await parse(data)\nawait save(doc)`,
  },
]

const externalPkgs: Record<string, string[]> = {
  TypeScript: ['zod', 'pg', 'ioredis', 'jose', 'lodash.merge', 'pino', 'stripe', 'undici', 'tar-stream', 'semver-parse'],
  Go: ['grpc', 'pgx', 'zap', 'cobra', 'protobuf', 'x/crypto', 'prometheus', 'redis/v9', 'viper', 'testify'],
  Python: ['torch', 'numpy', 'fastapi', 'pydantic', 'boto3', 'pillow', 'ray', 'pyyaml', 'requests', 'onnx'],
  Kotlin: ['okhttp', 'retrofit', 'room', 'hilt', 'coroutines', 'compose-ui', 'moshi', 'coil', 'datastore', 'timber'],
}

export type RepoData = ReturnType<typeof buildRepoData>

function buildRepoData(repo: Repo) {
  const r = createRng(repo.id)
  const between = (min: number, max: number) => Math.round(min + r() * (max - min))
  const ext = extByLang[repo.language]
  const dirs = dirsByLang[repo.language]

  const dirBias = Object.fromEntries(dirs.map((d) => [d, r()]))

  const heatmap: HeatCell[] = []
  for (const dir of dirs) {
    let base = 20 + dirBias[dir] * 60
    for (let week = 0; week < 16; week++) {
      base = clamp(base + (r() - 0.48) * 18, 4, 98)
      heatmap.push({
        dir,
        week,
        risk: Math.round(base),
        churn: Math.round(clamp(base * 0.8 + (r() - 0.5) * 40, 2, 100)),
        complexity: Math.round(clamp(30 + dirBias[dir] * 50 + (r() - 0.5) * 20, 5, 100)),
      })
    }
  }

  const files: FileMetric[] = []
  for (let i = 0; i < 28; i++) {
    const dir = dirs[i % dirs.length]
    const stem = fileStems[between(0, fileStems.length - 1)]
    const path = `${dir}/${stem}${i > 11 ? `_${i}` : ''}.${ext}`
    const complexity = between(4, 48)
    const churn = between(2, 90)
    const coverage = between(18, 96)
    const risk = Math.round(clamp(complexity * 0.9 + churn * 0.5 - coverage * 0.35 + dirBias[dir] * 25, 3, 99))
    const signalCount = risk > 70 ? 3 : risk > 45 ? 2 : 1
    const shuffled = [...signalPool]
    for (let j = shuffled.length - 1; j > 0; j--) {
      const k = Math.floor(r() * (j + 1))
      ;[shuffled[j], shuffled[k]] = [shuffled[k], shuffled[j]]
    }
    const signals = shuffled.slice(0, signalCount)
    files.push({
      path,
      dir,
      loc: between(60, 1400),
      churn,
      complexity,
      coverage,
      risk,
      predictedBugs: Math.round((risk / 100) * between(1, 9)),
      owner: owners[between(0, owners.length - 1)],
      lastChanged: between(0, 40),
      signals,
    })
  }
  files.sort((a, b) => b.risk - a.risk)

  const activity = Array.from({ length: 90 }, (_, i) => {
    const day = new Date(Date.UTC(2026, 11, 16 - (89 - i)))
    const weekday = day.getUTCDay()
    const weekend = weekday === 0 || weekday === 6
    const commits = weekend ? between(0, 6) : between(8, 42)
    return {
      date: day.toISOString().slice(0, 10),
      commits,
      additions: commits * between(30, 90),
      deletions: commits * between(10, 60),
      aiReviews: Math.round(commits * (0.4 + r() * 0.5)),
    }
  })

  const evolution = Array.from({ length: 12 }, (_, i) => {
    const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i]
    return {
      month,
      loc: 82000 + i * between(2400, 5200),
      complexity: Math.round(clamp(28 - i * 0.6 + (r() - 0.5) * 4, 10, 40) * 10) / 10,
      coverage: Math.round(clamp(58 + i * 1.6 + (r() - 0.5) * 5, 30, 95)),
      debt: Math.round(clamp(420 - i * 12 + (r() - 0.5) * 60, 120, 600)),
    }
  })
  for (let i = 1; i < evolution.length; i++) {
    evolution[i].loc = Math.max(evolution[i].loc, evolution[i - 1].loc + 900)
  }

  const contributors = owners.map((name) => ({
    name,
    commits: between(40, 420),
    additions: between(4000, 42000),
    deletions: between(1500, 24000),
    ownership: 0,
    focus: dirs[between(0, dirs.length - 1)],
  }))
  const totalCommits = contributors.reduce((s, c) => s + c.commits, 0)
  contributors.forEach((c) => (c.ownership = Math.round((c.commits / totalCommits) * 100)))
  contributors.sort((a, b) => b.commits - a.commits)

  const severities: AlertSeverity[] = ['critical', 'high', 'high', 'medium', 'medium', 'medium', 'low', 'low']
  const statuses: AlertStatus[] = ['open', 'open', 'open', 'triaged', 'resolved']
  const alerts: SecurityAlert[] = alertTemplates.map((t, i) => {
    const severity = severities[between(0, severities.length - 1)]
    const cvssBase = { critical: 9.1, high: 7.4, medium: 5.2, low: 2.8 }[severity]
    return {
      ...t,
      id: `SEC-${1200 + i * 7 + between(0, 6)}`,
      severity,
      cvss: Math.round((cvssBase + r() * 0.8) * 10) / 10,
      detectedDaysAgo: between(0, 45),
      status: statuses[between(0, statuses.length - 1)],
      location:
        t.category === 'Dependency'
          ? `package: ${t.title.match(/(lodash\.merge|semver-parse|tar-stream)/)?.[0] ?? externalPkgs[repo.language][between(0, 9)]}`
          : `${dirs[between(0, dirs.length - 1)]}/${fileStems[between(0, fileStems.length - 1)]}.${ext}:${between(12, 480)}`,
    }
  })

  const alertTrend = Array.from({ length: 10 }, (_, i) => ({
    week: `W${41 + i}`,
    critical: between(0, 2),
    high: between(1, 5),
    medium: between(2, 8),
    low: between(1, 6),
  }))

  const depNodes: DepNode[] = [
    { id: 'root', name: repo.name, kind: 'root', version: '3.8.0', latest: '3.8.0', vulns: 0, size: 1 },
    ...dirs.map((d) => ({
      id: d,
      name: d.split('/').pop() ?? d,
      kind: 'internal' as const,
      version: 'workspace',
      latest: 'workspace',
      vulns: 0,
      size: between(2, 9),
    })),
    ...externalPkgs[repo.language].map((p) => {
      const major = between(1, 6)
      const minor = between(0, 14)
      const outdated = r() > 0.55
      return {
        id: `pkg:${p}`,
        name: p,
        kind: 'external' as const,
        version: `${major}.${minor}.${between(0, 9)}`,
        latest: outdated ? `${major + (r() > 0.5 ? 1 : 0)}.${minor + between(1, 4)}.0` : `${major}.${minor}.${between(0, 9)}`,
        vulns: ['lodash.merge', 'semver-parse', 'tar-stream', 'pyyaml', 'okhttp', 'x/crypto'].includes(p) ? between(1, 3) : r() > 0.85 ? 1 : 0,
        size: between(2, 8),
      }
    }),
  ]
  const depEdges: DepEdge[] = []
  dirs.forEach((d) => depEdges.push({ source: 'root', target: d }))
  dirs.forEach((d, i) => {
    const internalLinks = between(0, 2)
    for (let k = 0; k < internalLinks; k++) {
      const target = dirs[(i + between(1, dirs.length - 1)) % dirs.length]
      if (target !== d && !depEdges.some((e) => e.source === d && e.target === target)) {
        depEdges.push({ source: d, target })
      }
    }
    const extLinks = between(1, 3)
    for (let k = 0; k < extLinks; k++) {
      const pkg = externalPkgs[repo.language][between(0, 9)]
      const target = `pkg:${pkg}`
      if (!depEdges.some((e) => e.source === d && e.target === target)) {
        depEdges.push({ source: d, target })
      }
    }
  })
  externalPkgs[repo.language].forEach((p) => {
    const id = `pkg:${p}`
    if (!depEdges.some((e) => e.target === id)) {
      depEdges.push({ source: dirs[between(0, dirs.length - 1)], target: id })
    }
  })

  const suggestions: Suggestion[] = suggestionTemplates.map((t, i) => {
    const file = files[(i * 3) % files.length]
    return {
      ...t,
      id: `RF-${300 + i}`,
      file: file.path,
      impact: between(35, 96),
      confidence: between(71, 98),
      debtHours: t.effort === 'L' ? between(18, 40) : t.effort === 'M' ? between(6, 16) : between(1, 5),
    }
  })
  suggestions.sort((a, b) => b.impact - a.impact)

  const languages = [
    { name: repo.language, share: between(62, 78) },
    { name: 'SQL', share: between(4, 10) },
    { name: 'YAML', share: between(3, 8) },
    { name: 'Shell', share: between(1, 4) },
  ]
  const langRemainder = 100 - languages.reduce((s, l) => s + l.share, 0)
  languages.push({ name: 'Other', share: Math.max(langRemainder, 1) })

  const avgRisk = Math.round(files.reduce((s, f) => s + f.risk, 0) / files.length)
  const openAlerts = alerts.filter((a) => a.status !== 'resolved').length
  const health = Math.round(clamp(100 - avgRisk * 0.6 - openAlerts * 1.2 + evolution[11].coverage * 0.25, 30, 96))

  const insights = [
    {
      tone: 'danger' as const,
      title: `${files[0].path.split('/').pop()} is the riskiest file`,
      body: `Risk ${files[0].risk}/100 driven by ${files[0].signals[0].toLowerCase()}. ${files[0].predictedBugs} bugs predicted next sprint.`,
    },
    {
      tone: 'warning' as const,
      title: `${alerts.filter((a) => a.severity === 'critical' && a.status !== 'resolved').length} unresolved critical alerts`,
      body: 'Dependency vulnerabilities account for most exposure. Two can be fixed with a minor version bump.',
    },
    {
      tone: 'info' as const,
      title: `Coverage up ${evolution[11].coverage - evolution[8].coverage}% over the last quarter`,
      body: 'AI-generated test proposals were accepted in 61% of reviewed pull requests.',
    },
  ]

  return {
    repo,
    heatmap,
    dirs,
    files,
    activity,
    evolution,
    contributors,
    alerts,
    alertTrend,
    depNodes,
    depEdges,
    suggestions,
    languages,
    insights,
    stats: {
      health,
      avgRisk,
      highRiskFiles: files.filter((f) => f.risk >= 70).length,
      openAlerts,
      debtHours: evolution[11].debt,
      coverage: evolution[11].coverage,
      commits30: activity.slice(-30).reduce((s, d) => s + d.commits, 0),
    },
  }
}

const cache = new Map<string, RepoData>()
export function getRepoData(repoId: string): RepoData {
  const hit = cache.get(repoId)
  if (hit) return hit
  const repo = repos.find((r) => r.id === repoId) ?? repos[0]
  const data = buildRepoData(repo)
  cache.set(repoId, data)
  return data
}

export function riskTone(risk: number): 'low' | 'medium' | 'high' | 'critical' {
  if (risk >= 80) return 'critical'
  if (risk >= 60) return 'high'
  if (risk >= 35) return 'medium'
  return 'low'
}

export function riskColor(value: number) {
  if (value >= 75) return `color-mix(in oklch, var(--destructive) ${55 + (value - 75) * 1.8}%, var(--card))`
  if (value >= 50) return `color-mix(in oklch, var(--warning) ${45 + (value - 50) * 1.6}%, var(--card))`
  if (value >= 25) return `color-mix(in oklch, var(--chart-1) ${30 + (value - 25) * 1.2}%, var(--card))`
  return `color-mix(in oklch, var(--chart-4) ${15 + value}%, var(--card))`
}
