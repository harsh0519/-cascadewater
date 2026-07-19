'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Database,
  Zap,
  Network,
  GitBranch,
  Store,
  FileText,
  Droplets,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/entities', label: 'Entities', icon: Database },
  { href: '/matching', label: 'Matching', icon: Zap },
  { href: '/symbiosis', label: 'Symbiosis', icon: Network },
  { href: '/visualizer', label: 'Visualizer', icon: GitBranch },
  { href: '/registry', label: 'Registry', icon: Store },
  { href: '/reports', label: 'Reports', icon: FileText },
]

export function Sidebar() {
  const path = usePathname()

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-60 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 h-14 border-b border-gray-200">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-700">
          <Droplets className="h-4 w-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900 tracking-tight">CascadeWater</p>
          <p className="text-[10px] text-gray-500 leading-tight">Circular Water Intelligence</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = path === href || (href !== '/' && path.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-teal-700/10 text-teal-800'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 flex-shrink-0',
                  active ? 'text-teal-700' : 'text-gray-400 group-hover:text-gray-600'
                )}
              />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-200 px-5 py-4">
        <p className="text-[10px] text-gray-500">Pilot Zone: Peenya Industrial Estate</p>
        <p className="text-[10px] text-gray-400 mt-0.5">Standards: CPHEEO / WHO 2006</p>
      </div>
    </aside>
  )
}
