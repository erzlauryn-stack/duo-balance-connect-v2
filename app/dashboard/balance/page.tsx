'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowRight, Check, RefreshCw, Scale } from 'lucide-react'
import { MonthSelector } from '@/components/month-selector'
import type { Profile, Transaction } from '@/lib/types'

export default function BalancePage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [householdId, setHouseholdId] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSettling, setIsSettling] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(new Date())
  const [accountCreatedAt, setAccountCreatedAt] = useState<Date | null>(null)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) return
      setCurrentUserId(user.id)

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (!profile?.household_id) return
      setHouseholdId(profile.household_id)

      // Get household to find creation date
      const { data: household } = await supabase
        .from('households')
        .select('created_at')
        .eq('id', profile.household_id)
        .single()

      if (household?.created_at) {
        setAccountCreatedAt(new Date(household.created_at))
      }

      // Get all profiles in household
      const { data: householdProfiles } = await supabase
        .from('profiles')
        .select('*')
        .eq('household_id', profile.household_id)

      if (householdProfiles) {
        setProfiles(householdProfiles)
      }

      // Calculate date range for selected month
      const monthStart = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1)
      const monthEnd = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0)
      const monthStartStr = monthStart.toISOString().split('T')[0]
      const monthEndStr = monthEnd.toISOString().split('T')[0]

      // Get shared transactions for selected month (expenses only)
      const { data: transactionsData } = await supabase
        .from('transactions')
        .select('*')
        .eq('household_id', profile.household_id)
        .eq('transaction_type', 'shared')
        .eq('entry_type', 'expense')
        .gte('transaction_date', monthStartStr)
        .lte('transaction_date', monthEndStr)
        .order('transaction_date', { ascending: false })

      if (transactionsData) {
        setTransactions(transactionsData)
      }
    } finally {
      setIsLoading(false)
    }
  }, [selectedMonth])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const isCurrentMonth = 
    selectedMonth.getMonth() === new Date().getMonth() && 
    selectedMonth.getFullYear() === new Date().getFullYear()

  // Calculate balance: (Total A - Total B) / 2
  const user1 = profiles[0]
  const user2 = profiles[1]

  const user1Total = transactions
    .filter(t => t.paid_by_user_id === user1?.id)
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const user2Total = transactions
    .filter(t => t.paid_by_user_id === user2?.id)
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const totalShared = user1Total + user2Total
  const fairShare = totalShared / 2
  const user1Balance = user1Total - fairShare // Positive = user1 is owed money
  const user2Balance = user2Total - fairShare // Positive = user2 is owed money

  // Determine who owes whom
  let debtor: Profile | undefined
  let creditor: Profile | undefined
  let amountOwed = 0

  if (user1Balance > 0) {
    // User1 paid more, so user2 owes user1
    creditor = user1
    debtor = user2
    amountOwed = Math.abs(user1Balance)
  } else if (user2Balance > 0) {
    // User2 paid more, so user1 owes user2
    creditor = user2
    debtor = user1
    amountOwed = Math.abs(user2Balance)
  }

  const getInitials = (name: string | null) => {
    if (!name) return '?'
    return name.charAt(0).toUpperCase()
  }

  const handleSettleAccounts = async () => {
    if (!creditor || !debtor || amountOwed <= 0) return
    
    setIsSettling(true)
    try {
      const supabase = createClient()
      
      // Create a settlement transaction (inverse transaction to reset balance)
      const { error } = await supabase
        .from('transactions')
        .insert({
          household_id: householdId,
          user_id: debtor.id,
          paid_by_user_id: debtor.id,
          title: `Reglement - ${debtor.display_name} vers ${creditor.display_name}`,
          amount: amountOwed,
          entry_type: 'expense',
          transaction_type: 'shared',
          payment_source: 'personal',
          category: 'Autre',
          transaction_date: new Date().toISOString().split('T')[0],
          is_recurring: false,
          is_future: false,
          notes: 'Reglement automatique des comptes',
        })

      if (!error) {
        // Refresh data
        fetchData()
      }
    } finally {
      setIsSettling(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (profiles.length < 2) {
    return (
      <div className="p-4 pb-24">
        <h1 className="mb-6 text-2xl font-bold text-foreground">Equilibre</h1>
        <Card className="border-0 shadow-lg">
          <CardContent className="py-8 text-center">
            <Scale className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">
              Invitez votre partenaire pour voir l&apos;equilibre des depenses
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-4 pb-24">
      <h1 className="mb-4 text-2xl font-bold text-foreground">Equilibre</h1>

      {/* Month Selector */}
      <div className="mb-6">
        <MonthSelector selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} minDate={accountCreatedAt} />
      </div>

      {/* Main Balance Card */}
      <Card className="mb-6 border-0 bg-gradient-to-br from-primary/10 to-accent/10 shadow-lg">
        <CardContent className="py-8">
          {amountOwed > 0.01 ? (
            <div className="text-center">
              <div className="mb-4 flex items-center justify-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/20 text-xl font-bold text-destructive">
                  {getInitials(debtor?.display_name)}
                </div>
                <ArrowRight className="h-6 w-6 text-muted-foreground" />
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success/20 text-xl font-bold text-success">
                  {getInitials(creditor?.display_name)}
                </div>
              </div>
              <p className="text-lg text-muted-foreground">
                {debtor?.id === currentUserId ? 'Tu dois' : `${debtor?.display_name} doit`}
              </p>
              <p className="my-2 text-4xl font-bold text-foreground">
                {amountOwed.toFixed(2)} EUR
              </p>
              <p className="text-lg text-muted-foreground">
                {creditor?.id === currentUserId ? 'a toi' : `a ${creditor?.display_name}`}
              </p>
            </div>
          ) : (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
                <Check className="h-8 w-8 text-success" />
              </div>
              <p className="text-xl font-semibold text-foreground">Comptes equilibres</p>
              <p className="mt-2 text-muted-foreground">
                Aucune dette entre vous ce mois-ci
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="mb-6 grid grid-cols-2 gap-4">
        <Card className="border-0 shadow-lg">
          <CardContent className="py-4 text-center">
            <div className="mb-2 flex h-10 w-10 mx-auto items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
              {getInitials(user1?.display_name)}
            </div>
            <p className="text-sm text-muted-foreground">{user1?.display_name || 'Partenaire 1'}</p>
            <p className="text-xl font-bold text-foreground">{user1Total.toFixed(0)} EUR</p>
            <p className="text-xs text-muted-foreground">depenses payees</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg">
          <CardContent className="py-4 text-center">
            <div className="mb-2 flex h-10 w-10 mx-auto items-center justify-center rounded-full bg-accent/20 text-sm font-bold text-accent-foreground">
              {getInitials(user2?.display_name)}
            </div>
            <p className="text-sm text-muted-foreground">{user2?.display_name || 'Partenaire 2'}</p>
            <p className="text-xl font-bold text-foreground">{user2Total.toFixed(0)} EUR</p>
            <p className="text-xs text-muted-foreground">depenses payees</p>
          </CardContent>
        </Card>
      </div>

      {/* Settle Button - only for current month */}
      {amountOwed > 0.01 && isCurrentMonth && (
        <Button
          onClick={handleSettleAccounts}
          disabled={isSettling}
          className="mb-6 w-full"
          size="lg"
        >
          {isSettling ? (
            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Check className="mr-2 h-4 w-4" />
          )}
          Solder les comptes
        </Button>
      )}

      {/* Past month indicator */}
      {!isCurrentMonth && (
        <Card className="mb-6 border-0 bg-muted/50 shadow-sm">
          <CardContent className="py-3 text-center">
            <p className="text-sm text-muted-foreground">
              Consultation de l&apos;historique - mois clos
            </p>
          </CardContent>
        </Card>
      )}

      {/* Transaction History */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="text-base">Historique du mois</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="py-4 text-center text-muted-foreground">
              Aucune depense commune ce mois-ci
            </p>
          ) : (
            <div className="space-y-3">
              {transactions.map((transaction) => {
                const payer = profiles.find(p => p.id === transaction.paid_by_user_id)
                const isUser1 = transaction.paid_by_user_id === user1?.id
                
                return (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between rounded-lg bg-muted/50 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                        isUser1 
                          ? 'bg-primary/20 text-primary' 
                          : 'bg-accent/20 text-accent-foreground'
                      }`}>
                        {getInitials(payer?.display_name)}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{transaction.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(transaction.transaction_date).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-foreground">
                        {transaction.amount.toFixed(2)} EUR
                      </p>
                      <p className="text-xs text-muted-foreground">
                        paye par {getInitials(payer?.display_name)}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Explanation */}
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Calcul : (Total {user1?.display_name || 'A'} - Total {user2?.display_name || 'B'}) / 2
      </p>
    </div>
  )
}
