import * as React from 'react'
import { cn } from '@/lib/utils'

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'outline' | 'success' | 'warning' | 'destructive'
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-2 py-0.5 text-xs font-medium',
        variant === 'default' && 'bg-teal-700/10 text-teal-800',
        variant === 'outline' && 'bg-transparent text-gray-600 ring-1 ring-inset ring-gray-300',
        variant === 'success' && 'bg-green-600/10 text-green-700',
        variant === 'warning' && 'bg-amber-600/10 text-amber-700',
        variant === 'destructive' && 'bg-red-600/10 text-red-700',
        className
      )}
      {...props}
    />
  )
}
