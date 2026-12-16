'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { getRepoData, repos, type RepoData } from '@/lib/devintel-data'

type RepoContextValue = {
  repoId: string
  setRepoId: (id: string) => void
  data: RepoData
  fixed: Set<string>
  applyFix: (id: string) => void
  autofixOpen: boolean
  setAutofixOpen: (open: boolean) => void
}

const RepoContext = createContext<RepoContextValue | null>(null)

export function RepoProvider({ children }: { children: React.ReactNode }) {
  const [repoId, setRepoId] = useState(repos[0].id)
  const [fixedByRepo, setFixedByRepo] = useState<Record<string, string[]>>({})
  const [autofixOpen, setAutofixOpen] = useState(false)

  const applyFix = useCallback(
    (id: string) =>
      setFixedByRepo((prev) => {
        const current = prev[repoId] ?? []
        return current.includes(id) ? prev : { ...prev, [repoId]: [...current, id] }
      }),
    [repoId],
  )

  const value = useMemo(
    () => ({
      repoId,
      setRepoId,
      data: getRepoData(repoId),
      fixed: new Set(fixedByRepo[repoId] ?? []),
      applyFix,
      autofixOpen,
      setAutofixOpen,
    }),
    [repoId, fixedByRepo, applyFix, autofixOpen],
  )
  return <RepoContext.Provider value={value}>{children}</RepoContext.Provider>
}

export function RepoScope({ children }: { children: React.ReactNode }) {
  const { repoId } = useRepo()
  return (
    <div key={repoId} className="flex flex-1 flex-col gap-4">
      {children}
    </div>
  )
}

export function useRepo() {
  const ctx = useContext(RepoContext)
  if (!ctx) throw new Error('useRepo must be used inside RepoProvider')
  return ctx
}
