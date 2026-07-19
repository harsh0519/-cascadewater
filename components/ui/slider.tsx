'use client'
import * as React from 'react'
import { cn } from '@/lib/utils'

export interface SliderProps {
  value: number[]
  onValueChange: (v: number[]) => void
  min?: number
  max?: number
  step?: number
  className?: string
}

export function Slider({ value, onValueChange, min = 0, max = 100, step = 1, className }: SliderProps) {
  const pct = ((value[0] - min) / (max - min)) * 100
  return (
    <div className={cn('relative flex items-center w-full h-5', className)}>
      <div className="relative w-full h-1.5 rounded-full bg-gray-200">
        <div
          className="absolute left-0 top-0 h-full rounded-full bg-teal-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value[0]}
        onChange={e => onValueChange([Number(e.target.value)])}
        className="absolute w-full h-full opacity-0 cursor-pointer"
      />
      <div
        className="absolute h-4 w-4 rounded-full border-2 border-teal-700 bg-white"
        style={{ left: `calc(${pct}% - 8px)` }}
      />
    </div>
  )
}
