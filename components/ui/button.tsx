'use client'
import * as React from 'react'
import { cn } from '@/lib/utils'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'ghost' | 'destructive' | 'secondary' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap text-sm',
          variant === 'default' && 'bg-teal-700 text-white hover:bg-teal-800',
          variant === 'outline' && 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
          variant === 'ghost' && 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
          variant === 'destructive' && 'bg-red-600 text-white hover:bg-red-700',
          variant === 'secondary' && 'bg-gray-100 text-gray-700 hover:bg-gray-200',
          variant === 'link' && 'text-teal-700 underline-offset-4 hover:underline p-0 h-auto',
          size === 'default' && 'h-9 px-4 py-2',
          size === 'sm' && 'h-7 px-3 text-xs',
          size === 'lg' && 'h-11 px-6',
          size === 'icon' && 'h-9 w-9',
          className
        )}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'
