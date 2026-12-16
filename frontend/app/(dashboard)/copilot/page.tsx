import type { Metadata } from 'next'
import { CopilotView } from '@/components/devintel/copilot/copilot-view'

export const metadata: Metadata = { title: 'Fix Copilot — DevIntel' }

export default function Page() {
  return <CopilotView />
}
