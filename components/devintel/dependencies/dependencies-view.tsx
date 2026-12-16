'use client'

import { useMemo, useState } from 'react'
import { ArrowUpCircle, Boxes } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { useRepo } from '../repo-context'
import { Panel, Segmented, StatCard } from '../primitives'
import { DependencyGraph, matchesFilter, type GraphFilter } from './dependency-graph'

export function DependenciesView() {
  const { data } = useRepo()
  const [filter, setFilter] = useState<GraphFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const externals = data.depNodes.filter((n) => n.kind === 'external')
  const vulnerable = externals.filter((n) => n.vulns > 0)
  const outdated = externals.filter((n) => n.latest !== n.version)
  const selected = data.depNodes.find((n) => n.id === selectedId) ?? null

  const relations = useMemo(() => {
    if (!selected) return { uses: [], usedBy: [] }
    const name = (id: string) => data.depNodes.find((n) => n.id === id)?.name ?? id
    return {
      uses: data.depEdges.filter((e) => e.source === selected.id).map((e) => name(e.target)),
      usedBy: data.depEdges.filter((e) => e.target === selected.id).map((e) => name(e.source)),
    }
  }, [selected, data])

  return (
    <>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Direct packages" value={externals.length} />
        <StatCard label="Internal modules" value={data.dirs.length} delay={60} />
        <StatCard label="Vulnerable packages" value={vulnerable.length} delay={120} hint={`${vulnerable.reduce((s, n) => s + n.vulns, 0)} known CVEs`} />
        <StatCard label="Outdated packages" value={outdated.length} delay={180} hint="Newer version available" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <Panel
          title="Dependency graph"
          description="Drag nodes to rearrange. Hover to trace connections, click to inspect."
          action={
            <Segmented
              label="Highlight"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'vulnerable', label: 'Vulnerable' },
                { value: 'outdated', label: 'Outdated' },
              ]}
            />
          }
        >
          <DependencyGraph
            nodes={data.depNodes}
            edges={data.depEdges}
            filter={filter}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </Panel>

        <Panel title="Inspector">
          {selected ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <span className="text-xs capitalize text-muted-foreground">{selected.kind === 'root' ? 'application' : selected.kind}</span>
                <span className="break-all font-mono text-base font-medium">{selected.name}</span>
              </div>
              {selected.kind === 'external' && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1 rounded-md bg-secondary p-2.5">
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Installed</span>
                    <span className="font-mono text-sm">{selected.version}</span>
                  </div>
                  <div className="flex flex-col gap-1 rounded-md bg-secondary p-2.5">
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Latest</span>
                    <span className={cn('font-mono text-sm', selected.latest !== selected.version && 'text-warning')}>{selected.latest}</span>
                  </div>
                </div>
              )}
              {selected.vulns > 0 && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm leading-relaxed">
                  <span className="font-medium text-destructive">
                    {selected.vulns} known {selected.vulns === 1 ? 'vulnerability' : 'vulnerabilities'}.
                  </span>{' '}
                  Upgrading to {selected.latest} resolves {selected.latest !== selected.version ? 'all' : 'none'} of them.
                </div>
              )}
              <RelationList label="Depends on" items={relations.uses} />
              <RelationList label="Used by" items={relations.usedBy} />
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 text-sm text-muted-foreground">
              <Boxes className="size-5 text-primary" />
              <p className="text-pretty">Select a node in the graph or a row below to see versions, vulnerabilities and dependents.</p>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Packages" description="Sorted by exposure">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Package</TableHead>
                <TableHead>Installed</TableHead>
                <TableHead>Latest</TableHead>
                <TableHead className="text-right">Vulns</TableHead>
                <TableHead className="text-right">Dependents</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...externals]
                .sort((a, b) => b.vulns - a.vulns || Number(b.latest !== b.version) - Number(a.latest !== a.version))
                .map((n) => (
                  <TableRow
                    key={n.id}
                    className={cn('cursor-pointer', selectedId === n.id && 'bg-accent', !matchesFilter(n, filter) && 'opacity-40')}
                    onClick={() => setSelectedId(n.id)}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setSelectedId(n.id)}
                  >
                    <TableCell className="font-mono text-xs">{n.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{n.version}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {n.latest !== n.version ? (
                        <span className="inline-flex items-center gap-1 text-warning">
                          <ArrowUpCircle className="size-3" />
                          {n.latest}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">up to date</span>
                      )}
                    </TableCell>
                    <TableCell className={cn('text-right font-mono text-xs', n.vulns > 0 && 'text-destructive')}>{n.vulns}</TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {data.depEdges.filter((e) => e.target === n.id).length}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </>
  )
}

function RelationList({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label} <span className="font-mono">({items.length})</span>
      </span>
      {items.length ? (
        <div className="flex flex-wrap gap-1.5">
          {items.map((i) => (
            <span key={i} className="rounded border border-border px-1.5 py-0.5 font-mono text-xs">
              {i}
            </span>
          ))}
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">None</span>
      )}
    </div>
  )
}
