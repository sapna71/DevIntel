'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, RefreshCw, Terminal, Wand2 } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { navItems } from './nav-items'
import { useRepo } from './repo-context'
import { SidebarBody } from './app-sidebar'

export function Topbar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scanning, setScanning] = useState(false)
  const { data, setAutofixOpen } = useRepo()
  const current = navItems.find((n) => (n.href === '/' ? pathname === '/' : pathname.startsWith(n.href)))

  function rescan() {
    setScanning(true)
    setTimeout(() => setScanning(false), 1800)
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur md:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
        <Menu />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="hidden font-mono text-muted-foreground sm:inline">
          {data.repo.org}/{data.repo.name}
        </span>
        <span className="hidden text-muted-foreground sm:inline" aria-hidden>
          /
        </span>
        <h1 className="truncate font-medium">{current?.label ?? 'DevIntel'}</h1>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <span className="hidden items-center gap-1.5 rounded-md border border-border px-2 py-1 font-mono text-xs text-muted-foreground md:flex">
          {data.repo.language}
        </span>
        <Button variant="outline" size="sm" onClick={rescan} disabled={scanning} aria-label="Rescan repository">
          <RefreshCw className={scanning ? 'animate-spin' : undefined} />
          <span className="hidden sm:inline">{scanning ? 'Scanning…' : 'Rescan'}</span>
        </Button>
        {!pathname.startsWith('/copilot') && (
          <Link href="/copilot" aria-label="Open Fix Copilot" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <Terminal />
            <span className="hidden sm:inline">Copilot</span>
          </Link>
        )}
        <Button size="sm" onClick={() => setAutofixOpen(true)}>
          <Wand2 />
          Autofix all
        </Button>
      </div>
    </header>
  )
}
