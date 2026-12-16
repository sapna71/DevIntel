'use client'

import { useEffect, useRef, useState } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { Streamdown } from 'streamdown'
import { ArrowUp, RotateCcw, Square, Terminal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useRepo } from '../repo-context'

const starters = [
  'What should I fix first, and why?',
  'Write a patch for the most critical security alert',
  'Generate tests for the riskiest file',
  'Which dependency upgrades are safe to batch?',
  'Plan a sprint that cuts tech debt by 30%',
  'Which findings can Autofix not handle?',
]

export function CopilotChat({ pending, onPendingSent }: { pending: string | null; onPendingSent: () => void }) {
  const { repoId, data, fixed } = useRepo()
  const fixedRef = useRef<string[]>([])
  fixedRef.current = [...fixed]
  const [transport] = useState(
    () => new DefaultChatTransport({ api: '/api/chat', body: () => ({ repoId, fixed: fixedRef.current }) }),
  )
  const { messages, sendMessage, status, stop, error, regenerate } = useChat({ transport })
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const busy = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (pending && !busy) {
      sendMessage({ text: pending })
      onPendingSent()
    }
  }, [pending, busy, sendMessage, onPendingSent])

  function submit(text: string) {
    const value = text.trim()
    if (!value || busy) return
    sendMessage({ text: value })
    setInput('')
  }

  return (
    <section aria-label="Fix Copilot chat" className="rise flex min-h-[70dvh] flex-col rounded-lg border border-border bg-card lg:min-h-0">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Terminal className="size-4 text-primary" />
          <div className="flex flex-col">
            <h2 className="font-mono text-sm font-normal">copilot</h2>
            <span className="font-mono text-[11px] text-muted-foreground">
              context: {data.repo.org}/{data.repo.name} · {fixed.size} fixed
            </span>
          </div>
        </div>
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <span className={cn('size-1.5 rounded-full', busy ? 'animate-pulse bg-warning' : 'bg-primary')} aria-hidden />
          {busy ? 'thinking' : 'ready'}
        </span>
      </header>

      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 md:p-5">
        {messages.length === 0 ? (
          <div className="m-auto flex w-full max-w-xl flex-col gap-4">
            <div className="flex flex-col gap-1">
              <p className="font-mono text-sm text-foreground">{'> ask about any finding in this repo'}</p>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                Copilot reads the latest scan: open alerts, risky files, dependency drift and refactor proposals. Pick a
                suggestion on the left or start with one of these.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {starters.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => submit(s)}
                  className="rounded-md border border-border px-3 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={cn('flex flex-col gap-1.5', m.role === 'user' && 'items-end')}>
              <span className="font-mono text-[11px] text-muted-foreground">{m.role === 'user' ? 'you' : 'copilot'}</span>
              <div
                className={cn(
                  'max-w-full text-sm leading-relaxed',
                  m.role === 'user' ? 'rounded-md bg-secondary px-3 py-2 md:max-w-[80%]' : 'copilot-md w-full',
                )}
              >
                {m.parts.map((part, i) =>
                  part.type === 'text' ? (
                    m.role === 'user' ? (
                      <p key={i} className="whitespace-pre-wrap">
                        {part.text}
                      </p>
                    ) : (
                      <Streamdown key={i} isAnimating={status === 'streaming' && m.id === messages.at(-1)?.id}>
                        {part.text}
                      </Streamdown>
                    )
                  ) : null,
                )}
              </div>
            </div>
          ))
        )}
        {status === 'submitted' && (
          <span className="font-mono text-xs text-muted-foreground">
            analyzing scan<span className="animate-pulse">_</span>
          </span>
        )}
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/40 px-3 py-2 text-sm">
            <span className="text-destructive">Copilot could not respond.</span>
            <Button size="sm" variant="outline" onClick={() => regenerate()}>
              <RotateCcw />
              Retry
            </Button>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit(input)
        }}
        className="flex items-end gap-2 border-t border-border p-3"
      >
        <label htmlFor="copilot-input" className="sr-only">
          Ask Copilot
        </label>
        <Textarea
          id="copilot-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
              e.preventDefault()
              submit(input)
            }
          }}
          rows={1}
          placeholder="Ask how to fix something…"
          className="max-h-40 min-h-10 resize-none font-mono text-sm"
        />
        {busy ? (
          <Button type="button" size="icon" variant="outline" onClick={() => stop()} aria-label="Stop generating">
            <Square />
          </Button>
        ) : (
          <Button type="submit" size="icon" disabled={!input.trim()} aria-label="Send message">
            <ArrowUp />
          </Button>
        )}
      </form>
    </section>
  )
}
