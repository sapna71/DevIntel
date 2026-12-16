import { Bug, GitBranch, LayoutGrid, Network, ShieldAlert, Terminal, Wand2 } from 'lucide-react'

export const navItems = [
  { href: '/', label: 'Repository overview', short: 'Overview', icon: LayoutGrid },
  { href: '/bug-risk', label: 'Bug risk analysis', short: 'Bug risk', icon: Bug },
  { href: '/evolution', label: 'Code evolution', short: 'Evolution', icon: GitBranch },
  { href: '/security', label: 'Security alerts', short: 'Security', icon: ShieldAlert },
  { href: '/dependencies', label: 'Dependency graph', short: 'Dependencies', icon: Network },
  { href: '/refactoring', label: 'Refactoring suggestions', short: 'Refactoring', icon: Wand2 },
  { href: '/copilot', label: 'Fix Copilot', short: 'Copilot', icon: Terminal },
] as const
