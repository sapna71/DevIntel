'use client'

import { useMemo, useRef, useState } from 'react'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { DepEdge, DepNode } from '@/lib/devintel-data'
import { cn } from '@/lib/utils'

const W = 820
const H = 620
const CX = W / 2
const CY = H / 2

type Point = { x: number; y: number }

export type GraphFilter = 'all' | 'vulnerable' | 'outdated'

function initialLayout(nodes: DepNode[]) {
  const internals = nodes.filter((n) => n.kind === 'internal')
  const externals = nodes.filter((n) => n.kind === 'external')
  const pos: Record<string, Point> = { root: { x: CX, y: CY } }
  internals.forEach((n, i) => {
    const a = (i / internals.length) * Math.PI * 2 - Math.PI / 2
    pos[n.id] = { x: CX + Math.cos(a) * 150, y: CY + Math.sin(a) * 135 }
  })
  externals.forEach((n, i) => {
    const a = (i / externals.length) * Math.PI * 2 - Math.PI / 2 + 0.3
    pos[n.id] = { x: CX + Math.cos(a) * 340, y: CY + Math.sin(a) * 260 }
  })
  return pos
}

export function matchesFilter(n: DepNode, filter: GraphFilter) {
  if (filter === 'vulnerable') return n.vulns > 0
  if (filter === 'outdated') return n.kind === 'external' && n.latest !== n.version
  return true
}

export function DependencyGraph({
  nodes,
  edges,
  filter,
  selectedId,
  onSelect,
}: {
  nodes: DepNode[]
  edges: DepEdge[]
  filter: GraphFilter
  selectedId: string | null
  onSelect: (id: string | null) => void
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const base = useMemo(() => initialLayout(nodes), [nodes])
  const [overrides, setOverrides] = useState<Record<string, Point>>({})
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const drag = useRef<{ id: string; moved: boolean } | null>(null)

  const pos = (id: string) => overrides[id] ?? base[id]
  const focusId = hoverId ?? selectedId

  const neighbors = useMemo(() => {
    if (!focusId) return null
    const set = new Set<string>([focusId])
    edges.forEach((e) => {
      if (e.source === focusId) set.add(e.target)
      if (e.target === focusId) set.add(e.source)
    })
    return set
  }, [focusId, edges])

  function toSvg(e: React.PointerEvent): Point {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const m = svg.getScreenCTM()
    if (!m) return { x: 0, y: 0 }
    const p = pt.matrixTransform(m.inverse())
    return { x: (p.x - CX) / zoom + CX, y: (p.y - CY) / zoom + CY }
  }

  function onPointerDown(e: React.PointerEvent, id: string) {
    ;(e.target as Element).setPointerCapture(e.pointerId)
    drag.current = { id, moved: false }
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return
    drag.current.moved = true
    const p = toSvg(e)
    const id = drag.current.id
    setOverrides((o) => ({ ...o, [id]: p }))
  }
  function onPointerUp(id: string) {
    if (drag.current && !drag.current.moved) onSelect(selectedId === id ? null : id)
    drag.current = null
  }

  return (
    <div className="relative overflow-hidden rounded-md border border-border bg-background/60">
      <div className="absolute top-3 right-3 z-10 flex gap-1">
        <Button size="icon-sm" variant="outline" onClick={() => setZoom((z) => Math.min(2, z + 0.15))} aria-label="Zoom in">
          <Plus />
        </Button>
        <Button size="icon-sm" variant="outline" onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))} aria-label="Zoom out">
          <Minus />
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          onClick={() => {
            setZoom(1)
            setOverrides({})
            onSelect(null)
          }}
          aria-label="Reset layout"
        >
          <RotateCcw />
        </Button>
      </div>
      <div className="absolute bottom-3 left-3 z-10 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-primary" aria-hidden /> internal module
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border border-muted-foreground" aria-hidden /> package
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-destructive" aria-hidden /> vulnerable
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-warning" aria-hidden /> outdated
        </span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="h-[480px] w-full touch-none select-none md:h-[580px]"
        role="img"
        aria-label="Dependency graph. Drag nodes to rearrange, click a node to inspect it."
        onPointerMove={onPointerMove}
        onClick={(e) => e.target === e.currentTarget && onSelect(null)}
      >
        <g transform={`translate(${CX} ${CY}) scale(${zoom}) translate(${-CX} ${-CY})`} className="transition-transform duration-300">
          <ellipse cx={CX} cy={CY} rx={150} ry={135} fill="none" stroke="var(--border)" strokeDasharray="2 6" />
          <ellipse cx={CX} cy={CY} rx={340} ry={260} fill="none" stroke="var(--border)" strokeDasharray="2 6" />
          {edges.map((e) => {
            const a = pos(e.source)
            const b = pos(e.target)
            if (!a || !b) return null
            const lit = neighbors?.has(e.source) && neighbors?.has(e.target) && (e.source === focusId || e.target === focusId)
            const mx = (a.x + b.x) / 2 + (CY - (a.y + b.y) / 2) * 0.12
            const my = (a.y + b.y) / 2 + ((a.x + b.x) / 2 - CX) * 0.12
            return (
              <path
                key={`${e.source}-${e.target}`}
                d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                fill="none"
                stroke={lit ? 'var(--primary)' : 'var(--border)'}
                strokeWidth={lit ? 1.8 : 1}
                strokeOpacity={neighbors && !lit ? 0.25 : 1}
                className="transition-[stroke,stroke-opacity] duration-200"
              />
            )
          })}
          {nodes.map((n) => {
            const p = pos(n.id)
            const outdated = n.kind === 'external' && n.latest !== n.version
            const faded = (neighbors && !neighbors.has(n.id)) || !matchesFilter(n, filter)
            const isSel = selectedId === n.id
            const r = n.kind === 'root' ? 26 : 8 + n.size * 1.6
            const fill =
              n.kind === 'root'
                ? 'var(--primary)'
                : n.vulns > 0
                  ? 'var(--destructive)'
                  : outdated
                    ? 'var(--warning)'
                    : n.kind === 'internal'
                      ? 'color-mix(in oklch, var(--primary) 70%, var(--card))'
                      : 'var(--card)'
            return (
              <g
                key={n.id}
                transform={`translate(${p.x} ${p.y})`}
                className={cn('cursor-grab transition-opacity duration-200 active:cursor-grabbing', faded && 'opacity-25')}
                onPointerDown={(e) => onPointerDown(e, n.id)}
                onPointerUp={() => onPointerUp(n.id)}
                onPointerEnter={() => setHoverId(n.id)}
                onPointerLeave={() => setHoverId(null)}
                tabIndex={0}
                role="button"
                aria-label={`${n.name}${n.vulns ? `, ${n.vulns} vulnerabilities` : ''}`}
                aria-pressed={isSel}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(isSel ? null : n.id)}
                onFocus={() => setHoverId(n.id)}
                onBlur={() => setHoverId(null)}
              >
                {isSel && <circle r={r + 6} fill="none" stroke="var(--foreground)" strokeWidth={1.5} strokeDasharray="3 3" />}
                {n.kind === 'internal' ? (
                  <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={4} fill={fill} />
                ) : (
                  <circle r={r} fill={fill} stroke={n.kind === 'external' ? 'var(--muted-foreground)' : 'none'} strokeWidth={1} />
                )}
                <text
                  y={n.kind === 'root' ? 4 : r + 14}
                  textAnchor="middle"
                  className="pointer-events-none font-mono"
                  fontSize={n.kind === 'root' ? 10 : 11}
                  fill={n.kind === 'root' ? 'var(--primary-foreground)' : 'var(--foreground)'}
                  fontWeight={n.kind === 'root' ? 600 : 400}
                >
                  {n.kind === 'root' ? n.name.slice(0, 10) : n.name}
                </text>
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}
