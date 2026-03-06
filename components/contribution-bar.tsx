'use client'

import { cn } from '@/lib/utils'

interface ContributionBarProps {
  user1Name: string
  user2Name: string
  user1Amount: number
  user2Amount: number
  className?: string
}

export function ContributionBar({
  user1Name,
  user2Name,
  user1Amount,
  user2Amount,
  className,
}: ContributionBarProps) {
  const total = user1Amount + user2Amount
  const user1Percentage = total > 0 ? (user1Amount / total) * 100 : 50
  const user2Percentage = total > 0 ? (user2Amount / total) * 100 : 50
  const difference = Math.abs(user1Amount - user2Amount)
  const owes = user1Amount > user2Amount ? user2Name : user1Name
  const owedTo = user1Amount > user2Amount ? user1Name : user2Name

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex justify-between text-sm">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-primary" />
          <span className="font-medium">{user1Name}</span>
          <span className="text-muted-foreground">{user1Amount.toFixed(2)} EUR</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">{user2Amount.toFixed(2)} EUR</span>
          <span className="font-medium">{user2Name}</span>
          <div className="h-3 w-3 rounded-full bg-accent" />
        </div>
      </div>
      
      <div className="flex h-4 overflow-hidden rounded-full bg-muted">
        <div 
          className="bg-primary transition-all duration-500"
          style={{ width: `${user1Percentage}%` }}
        />
        <div 
          className="bg-accent transition-all duration-500"
          style={{ width: `${user2Percentage}%` }}
        />
      </div>

      {total > 0 && difference > 0 && (
        <p className="text-center text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{owes}</span> doit{' '}
          <span className="font-medium text-foreground">{(difference / 2).toFixed(2)} EUR</span>{' '}
          a <span className="font-medium text-foreground">{owedTo}</span>
        </p>
      )}
      {(total === 0 || difference === 0) && (
        <p className="text-center text-sm text-success font-medium">
          Parfait equilibre !
        </p>
      )}
    </div>
  )
}
