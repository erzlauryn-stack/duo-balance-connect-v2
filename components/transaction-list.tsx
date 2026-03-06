'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { ShoppingBag, Home, Car, Heart, Gamepad2, ShoppingCart, Repeat, PiggyBank, HelpCircle, User, Trash2, Wallet, TrendingUp, Pencil } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import type { Transaction, Profile } from '@/lib/types'

const categoryIcons: Record<string, typeof ShoppingBag> = {
  Alimentation: ShoppingCart,
  Logement: Home,
  Transport: Car,
  Sante: Heart,
  Loisirs: Gamepad2,
  Shopping: ShoppingBag,
  Abonnements: Repeat,
  Epargne: PiggyBank,
  Autre: HelpCircle,
}

interface TransactionListProps {
  transactions: Transaction[]
  profiles: Profile[]
  currentUserId: string
  showType?: boolean
  allowDelete?: boolean
  allowEdit?: boolean
  onDelete?: (id: string) => void
  className?: string
}

export function TransactionList({
  transactions,
  profiles,
  currentUserId,
  showType = true,
  allowDelete = false,
  allowEdit = false,
  onDelete,
  className,
}: TransactionListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const getProfileName = (userId: string) => {
    const profile = profiles.find(p => p.id === userId)
    return profile?.display_name || 'Inconnu'
  }

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    const supabase = createClient()
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (!error && onDelete) {
      onDelete(id)
    }
    setDeletingId(null)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  }

  if (transactions.length === 0) {
    return (
      <div className={cn('py-8 text-center text-muted-foreground', className)}>
        Aucune transaction
      </div>
    )
  }

  return (
    <div className={cn('space-y-2', className)}>
      {transactions.map((transaction) => {
        const Icon = transaction.entry_type === 'income' ? TrendingUp : (categoryIcons[transaction.category] || HelpCircle)
        const isOwnTransaction = transaction.paid_by_user_id === currentUserId
        const isPrivate = transaction.transaction_type === 'private'
        const isIncome = transaction.entry_type === 'income'

        return (
          <div
            key={transaction.id}
            className={cn(
              "flex items-center gap-3 rounded-lg bg-card p-3 shadow-sm",
              isIncome && "border-l-4 border-l-success"
            )}
          >
            <div className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
              isIncome ? 'bg-success/10' : isPrivate ? 'bg-muted' : 'bg-primary/10'
            )}>
              <Icon className={cn('h-5 w-5', isIncome ? 'text-success' : isPrivate ? 'text-muted-foreground' : 'text-primary')} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-card-foreground truncate">{transaction.title}</p>
                {showType && isPrivate && (
                  <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                    Perso
                  </span>
                )}
                {transaction.is_recurring && (
                  <Repeat className="h-3 w-3 shrink-0 text-muted-foreground" />
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{formatDate(transaction.transaction_date)}</span>
                <span>-</span>
                <span className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {isOwnTransaction ? 'Vous' : getProfileName(transaction.paid_by_user_id)}
                </span>
              </div>
            </div>
            <div className="text-right flex items-center gap-2">
              <div>
                <p className={cn(
                  'font-semibold',
                  isIncome ? 'text-success' : isPrivate ? 'text-muted-foreground' : 'text-card-foreground'
                )}>
                  {isIncome ? '+' : '-'}{transaction.amount.toFixed(2)}
                </p>
                <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                  {isIncome && <span className="text-success">Revenu</span>}
                  {!isIncome && transaction.payment_source === 'personal' && !isPrivate && (
                    <span className="flex items-center gap-0.5 text-warning-foreground">
                      <Wallet className="h-3 w-3" />
                      Perso
                    </span>
                  )}
                  {!isIncome && transaction.payment_source !== 'personal' && <span>EUR</span>}
                </div>
              </div>
              {allowEdit && transaction.user_id === currentUserId && (
                <Link href={`/dashboard/transaction/${transaction.id}/edit`}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </Link>
              )}
              {allowDelete && transaction.user_id === currentUserId && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => handleDelete(transaction.id)}
                  disabled={deletingId === transaction.id}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
