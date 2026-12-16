import { convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessage } from 'ai'
import { getRepoData, repos } from '@/lib/devintel-data'
import { buildFixCatalog } from '@/lib/fix-catalog'

export const maxDuration = 30

function buildContext(repoId: string, fixed: Set<string>) {
  const data = getRepoData(repoId)
  const open = buildFixCatalog(data).filter((f) => !fixed.has(f.id))
  const files = data.files
    .slice(0, 8)
    .map((f) => `- ${f.path} risk=${f.risk} churn=${f.churn} complexity=${f.complexity} coverage=${f.coverage}% signals: ${f.signals.join('; ')}`)
  const deps = data.depNodes
    .filter((d) => d.kind === 'external' && (d.vulns > 0 || d.version !== d.latest))
    .map((d) => `- ${d.name} ${d.version} (latest ${d.latest}) vulns=${d.vulns}`)
  const findings = open.map(
    (f) => `- [${f.id}] ${f.severity.toUpperCase()} ${f.kind} "${f.title}" at ${f.location}. Fix: ${f.action}${f.autoFixable ? '' : ' (manual review)'}`,
  )

  return `Repository: ${data.repo.org}/${data.repo.name} (${data.repo.language}, branch ${data.repo.branch})
Health ${data.stats.health}/100 · avg risk ${data.stats.avgRisk} · coverage ${data.stats.coverage}% · tech debt ${data.stats.debtHours}h
Already fixed this session: ${fixed.size}

Open findings (${findings.length}):
${findings.join('\n')}

Riskiest files:
${files.join('\n')}

Outdated or vulnerable dependencies:
${deps.join('\n')}`
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const messages = body?.messages as UIMessage[] | undefined
  const repoId = typeof body?.repoId === 'string' ? body.repoId : ''
  const fixed = Array.isArray(body?.fixed) ? body.fixed.filter((x: unknown) => typeof x === 'string').slice(0, 500) : []

  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 60 || !repos.some((r) => r.id === repoId)) {
    return Response.json({ error: 'Invalid request' }, { status: 400 })
  }

  const result = streamText({
    model: 'anthropic/claude-sonnet-5.5',
    instructions: `You are DevIntel Copilot, a senior staff engineer embedded in a code intelligence dashboard.
Answer using ONLY the scan data below; reference findings by their [id], file paths and severities.
Be terse and technical. Prefer numbered fix plans, concrete code patches in fenced blocks, and exact commands.
When asked what to fix, prioritize by severity, exploitability, and blast radius, and say which items Autofix can handle.

${buildContext(repoId, new Set(fixed))}`,
    messages: await convertToModelMessages(messages),
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  })
}
