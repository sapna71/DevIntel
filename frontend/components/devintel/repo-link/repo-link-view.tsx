'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, Link2 } from 'lucide-react'
import { SiGithub } from '@icons-pack/react-simple-icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function AddRepositoryScreen() {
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
    <main className="grid min-h-svh place-items-center px-4 py-10">
      <section className="rise flex w-full max-w-md flex-col gap-6 rounded-lg border border-border bg-card p-6 md:p-8">
        <header className="flex flex-col gap-3">
          <div className="grid size-11 place-items-center rounded-md border border-primary/20 bg-primary/10 text-primary">
            <SiGithub className="size-5" aria-hidden />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-medium">Connect a repository</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Paste a GitHub repository URL to start analyzing bug risk, security, and code quality.
            </p>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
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

          {showError ? (
            <p id="repo-url-error" className="text-xs text-destructive">
              Enter a valid GitHub repository URL, like https://github.com/vercel/next.js.
            </p>
          ) : (
            <p id="repo-url-hint" className="text-xs leading-relaxed text-muted-foreground">
              We only read repository metadata and code. No write access is required.
            </p>
          )}

          <Button type="submit" size="lg" className="mt-1 w-full" disabled={url.trim().length === 0}>
            Analyze repository
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground">Public repositories only, for now.</p>
      </section>
    </main>
  )
}
