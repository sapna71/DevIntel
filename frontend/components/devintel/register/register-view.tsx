'use client'

import type { FormEvent } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'

export function RegisterView() {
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
            <h1 className="text-xl font-medium">Create your account</h1>
            <p className="text-sm text-muted-foreground">Start analyzing your repositories with DevIntel.</p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="name" className="text-sm font-medium">Name</label>
              <Input id="name" name="name" autoComplete="name" placeholder="Your name" required />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-sm font-medium">Email address</label>
              <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-sm font-medium">Password</label>
              <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
              <span className="text-xs text-muted-foreground">Use at least 8 characters.</span>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="confirm-password" className="text-sm font-medium">Confirm password</label>
              <Input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required />
            </div>
            <label htmlFor="terms" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Checkbox id="terms" name="terms" required />
              <span>I agree to the terms and conditions.</span>
            </label>
            <Button type="submit" size="lg" className="mt-1 w-full">Create account</Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </main>
  )
}
