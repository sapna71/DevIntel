'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, Check, ChevronsUpDown, FolderGit2, Plus, Link2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { repos } from '@/lib/devintel-data'
import { cn } from '@/lib/utils'
import { navItems } from './nav-items'
import { useRepo } from './repo-context'
import { Button } from '../ui/button'
import { Input } from '@/components/ui/input'

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-8 grid-cols-3 gap-0.5 rounded-md bg-sidebar-accent p-1.5" aria-hidden>
        {[0.2, 0.5, 0.9, 0.4, 1, 0.6, 0.9, 0.3, 0.5].map((o, i) => (
          <span key={i} className="rounded-[1px] bg-primary" style={{ opacity: o }} />
        ))}
      </div>
      <span className="font-mono text-base font-medium tracking-tight">DevIntel</span>
    </div>
  )
}

export function RepoSwitcher() {
  const { data, setRepoId } = useRepo()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex w-full items-center gap-2.5 rounded-md border border-sidebar-border bg-sidebar-accent/50 px-2.5 py-2 text-left transition-colors hover:bg-sidebar-accent"
        aria-label="Switch repository"
      >
        <FolderGit2 className="size-4 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-mono text-sm font-medium">{data.repo.name}</div>
          <div className="truncate text-xs text-muted-foreground">
            {data.repo.org} · {data.repo.branch}
          </div>
        </div>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
        {repos.map((r) => (
          <DropdownMenuItem key={r.id} onClick={() => setRepoId(r.id)} className="gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-mono text-sm">{r.name}</div>
              <div className="text-xs text-muted-foreground">{r.language}</div>
            </div>
            {r.id === data.repo.id && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function RepoAdder() {
  const [url, setUrl] = useState('')
  const [touched, setTouched] = useState(false)

  const isValid = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(url.trim())
  const showError = touched && url.trim().length > 0 && !isValid

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
      event.preventDefault()
      setTouched(true)
      if (!isValid) return
      // Intentionally not wired to any API call - Phase 2 will own that.
      console.log('Analyze repository:', url.trim())
    }
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="outline" size="icon" className="h-12 w-10 shrink-0">
            <Plus className="size-5" />
          </Button>
        }
      />

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add repository</DialogTitle>
          <DialogDescription>
            Enter the GitHub repository URL you want to add.
          </DialogDescription>
        </DialogHeader>

        {<form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
          <label htmlFor="repo-url" className="text-sm font-medium">
            GitHub repository URL
          </label>
          <div className="relative">
            <Link2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="repo-url"
              name="repoUrl"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://github.com/username/repository"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              onBlur={() => setTouched(true)}
              aria-invalid={showError}
              aria-describedby={showError ? 'repo-url-error' : 'repo-url-hint'}
              className="pl-9"
            />
          </div>

          {showError && (
            <p id="repo-url-error" className="text-xs text-destructive">
              Enter a valid GitHub repository URL, like https://github.com/vercel/next.js.
            </p>
          )}

          <Button type="submit" size="lg" className="mt-1 w-full" disabled={url.trim().length === 0}>
            Analyze repository
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        </form>}

      </DialogContent>
    </Dialog>
  )
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { data, fixed } = useRepo()
  const badges: Record<string, number> = {
    '/bug-risk': data.files.filter((f) => f.risk >= 70 && !fixed.has(`bug:${f.path}`)).length,
    '/security': data.alerts.filter((a) => a.status !== 'resolved' && !fixed.has(`sec:${a.id}`)).length,
    '/refactoring': data.suggestions.filter((s) => !fixed.has(`ref:${s.id}`)).length,
  }
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5">
      {navItems.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors',
              active
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
            )}
          >
            {active && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" aria-hidden />}
            <Icon className={cn('size-4', active && 'text-primary')} />
            <span className="flex-1">{item.label}</span>
            {badges[item.href] ? (
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 font-mono text-[11px] leading-none',
                  item.href === '/security' ? 'bg-destructive/20 text-destructive' : 'bg-secondary text-muted-foreground',
                )}
              >
                {badges[item.href]}
              </span>
            ) : null}
          </Link>
        )
      })}
    </nav>
  )
}

export function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useRepo()
  function handleLogout() {
    // TODO: Implement logout when authentication is integrated.
  }
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Logo />
      <div className="flex items-center gap-2">
        <RepoSwitcher />
        <RepoAdder />
      </div>
      <div className="flex flex-col gap-2">
        <span className="px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Analysis</span>
        <SidebarNav onNavigate={onNavigate} />
      </div>
      <div className="mt-auto flex flex-col gap-2 rounded-lg border border-sidebar-border p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Last scan</span>
          <span className="flex items-center gap-1.5 font-mono">
            <span className="size-1.5 animate-pulse rounded-full bg-primary" aria-hidden />
            4 min ago
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Files indexed</span>
          <span className="font-mono">{(data.evolution[11].loc / 92).toFixed(0)}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Model</span>
          <span className="font-mono">intel-v4</span>
        </div>
      </div>
      <Button onClick={handleLogout}>
        Logout
      </Button>
    </div>
  )
}

export function AppSidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:block">
      <SidebarBody />
    </aside>
  )
}
