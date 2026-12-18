'use client'

import type { FormEvent } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function LoginView() {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <main className="grid min-h-svh place-items-center px-4 py-10">
      <div className="rise w-full max-w-md">
        <Link href="/" className="mb-6 inline-flex font-mono text-sm font-medium tracking-wide text-primary">
          DevIntel
        </Link>
        <section className="flex flex-col gap-6 rounded-lg border border-border bg-card p-6 md:p-8">
          <header className="flex flex-col gap-1">
            <h1 className="text-xl font-medium">Welcome back</h1>
            <p className="text-sm text-muted-foreground">Sign in to your DevIntel account.</p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-sm font-medium">Email address</label>
              <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-sm font-medium">Password</label>
              <Input id="password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <Button type="submit" size="lg" className="mt-1 w-full">Sign in</Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">
              Create one
            </Link>
          </p>
        </section>
      </div>
    </main>
  )
}
