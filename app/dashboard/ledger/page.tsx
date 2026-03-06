'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TransactionList } from '@/components/transaction-list'
import { Plus, RefreshCw, Wallet } from 'lucide-react'
import Link from 'next/link'
import type { Household, Profile, Transaction } from '@/lib/types'

export default function LedgerPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    const supabase = createClient()
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setCurrentUserId(user.id)

      const { data: profile } = await supabase
        .from('profiles')
        .select('*, households(*)')
        .eq('id', user.id)
        .single()

      if (!profile?.household_id) return

      const householdData = profile.households as unknown as Household
      setHousehold(householdData)

      // Get all profiles in household
      const { data: householdProfiles } = await supabase
        .from('profiles')
        .select('*')
        .eq('household_id', profile.household_id)

      if (householdProfiles) {
        setProfiles(householdProfiles)
      }

      // Get cycle start date
      const cycleStartDate = getCycleStartDate(householdData.cycle_start_day)

      // Get private transactions for current user only
      const { data: transactionsData } = await supabase
        .from('transactions')
        .select('*')
        .eq('household_id', profile.household_id)
        .eq('transaction_type', 'private')
        .eq('user_id', user.id)
        .gte('transaction_date', cycleStartDate)
        .order('transaction_date', { ascending: false })

      if (transactionsData) {
        setTransactions(transactionsData)
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const getCycleStartDate = (cycleStartDay: number): string => {
    const today = new Date()
    const currentDay = today.getDate()
    
    let cycleStart: Date
    if (currentDay >= cycleStartDay) {
      cycleStart = new Date(today.getFullYear(), today.getMonth(), cycleStartDay)
    } else {
      cycleStart = new Date(today.getFullYear(), today.getMonth() - 1, cycleStartDay)
    }
    
    return cycleStart.toISOString().split('T')[0]
  }

  const totalPersonal = transactions.reduce((sum, t) => sum + Number(t.amount), 0)

  const handleDelete = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id))
  }

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Mon Ledger</h1>
          <p className="text-sm text-muted-foreground">Depenses personnelles</p>
        </div>
        <Button asChild size="icon" className="h-12 w-12 rounded-full shadow-lg">
          <Link href="/dashboard/transaction/new">
            <Plus className="h-6 w-6" />
            <span className="sr-only">Nouvelle depense</span>
          </Link>
        </Button>
      </div>

      {/* Summary */}
      <Card className="mb-6 border-0 bg-card shadow-lg">
        <CardContent className="flex items-center justify-between py-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Wallet className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total ce mois</p>
              <p className="text-2xl font-bold text-foreground">{totalPersonal.toFixed(2)} EUR</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="mb-6 border-primary/20 bg-primary/5">
        <CardContent className="py-4">
          <p className="text-sm text-muted-foreground">
            Les depenses personnelles ne sont visibles que par vous et ne sont pas 
            comptabilisees dans le budget commun du foyer.
          </p>
        </CardContent>
      </Card>

      {/* Transaction List */}
      <Card className="border-0 bg-transparent shadow-none">
        <CardHeader className="px-0 pb-3">
          <CardTitle className="text-base">Historique</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          {transactions.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-8">
                <Wallet className="mb-2 h-10 w-10 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Aucune depense personnelle</p>
                <Button asChild variant="link" className="mt-2">
                  <Link href="/dashboard/transaction/new">
                    Ajouter une depense
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <TransactionList
              transactions={transactions}
              profiles={profiles}
              currentUserId={currentUserId}
              showType={false}
              allowDelete={true}
              allowEdit={true}
              onDelete={handleDelete}
            />
          )}
        </CardContent>
      </Card>
    </main>
  )
}
