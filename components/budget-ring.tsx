'use client'

import { cn } from '@/lib/utils'

interface BudgetRingProps {
  spent: number
  budget: number
  size?: number
  strokeWidth?: number
  className?: string
}

export function BudgetRing({ 
  spent, 
  budget, 
  size = 200, 
  strokeWidth = 12,
  className 
}: BudgetRingProps) {
  const remaining = Math.max(0, budget - spent)
  const percentage = Math.min(100, (spent / budget) * 100)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percentage / 100) * circumference
  
  // Color based on percentage
  const getColor = () => {
    if (percentage >= 100) return 'text-destructive'
    if (percentage >= 80) return 'text-warning'
    return 'text-primary'
  }

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={cn('transition-all duration-500', getColor())}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center">
        <span className="text-sm font-medium text-muted-foreground">Restant</span>
        <span className={cn('text-3xl font-bold', remaining <= 0 ? 'text-destructive' : 'text-foreground')}>
          {remaining.toFixed(0)}
        </span>
        <span className="text-sm text-muted-foreground">EUR</span>
      </div>
    </div>
  )
}
