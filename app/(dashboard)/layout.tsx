import { AppSidebar } from '@/components/devintel/app-sidebar'
import { AutofixDialog } from '@/components/devintel/autofix/autofix-dialog'
import { RepoProvider, RepoScope } from '@/components/devintel/repo-context'
import { Topbar } from '@/components/devintel/topbar'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <RepoProvider>
      <div className="flex min-h-dvh">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="flex flex-1 flex-col p-4 md:p-6">
            <RepoScope>{children}</RepoScope>
          </main>
        </div>
      </div>
      <AutofixDialog />
    </RepoProvider>
  )
}
