'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BudgetRing } from '@/components/budget-ring'
import { ContributionBar } from '@/components/contribution-bar'
import { TransactionList } from '@/components/transaction-list'
import { MonthSelector } from '@/components/month-selector'
import { Plus, RefreshCw, ArrowRight, TrendingUp, Pencil } from 'lucide-react'
import { Input } from '@/components/ui/input'
import Link from 'next/link'
import type { Household, Profile, Transaction, DebtBalance } from '@/lib/types'

export default function DashboardPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)
  const [daysRemaining, setDaysRemaining] = useState(0)
  const [debtBalance, setDebtBalance] = useState<DebtBalance | null>(null)
  const [selectedMonth, setSelectedMonth] = useState(new Date())
  const [previousMonthSurplus, setPreviousMonthSurplus] = useState(0)
  const [accountCreatedAt, setAccountCreatedAt] = useState<Date | null>(null)
  const [isEditingBudget, setIsEditingBudget] = useState(false)
  const [manualBudgetAdjustment, setManualBudgetAdjustment] = useState(0)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    const supabase = createClient()
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setCurrentUserId(user.id)

      // Get profile with household
      const { data: profile } = await supabase
        .from('profiles')
        .select('*, households(*)')
        .eq('id', user.id)
        .single()

      if (!profile?.household_id) return

      const householdData = profile.households as unknown as Household
      setHousehold(householdData)
      
      // Set account creation date to limit month navigation
      const createdAt = new Date(householdData.created_at)
      setAccountCreatedAt(createdAt)

      // Calculate days remaining in cycle (only for current month)
      const today = new Date()
      const isCurrentMonth = 
        selectedMonth.getMonth() === today.getMonth() && 
        selectedMonth.getFullYear() === today.getFullYear()
      
      if (isCurrentMonth) {
        const currentDay = today.getDate()
        const cycleStart = householdData.cycle_start_day
        let nextCycleDate: Date
        
        if (currentDay >= cycleStart) {
          nextCycleDate = new Date(today.getFullYear(), today.getMonth() + 1, cycleStart)
        } else {
          nextCycleDate = new Date(today.getFullYear(), today.getMonth(), cycleStart)
        }
        
        const timeDiff = nextCycleDate.getTime() - today.getTime()
        setDaysRemaining(Math.ceil(timeDiff / (1000 * 60 * 60 * 24)))
      } else {
        setDaysRemaining(0)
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

      // Get transactions for selected month (shared only for dashboard)
      const { data: transactionsData } = await supabase
        .from('transactions')
        .select('*')
        .eq('household_id', profile.household_id)
        .eq('transaction_type', 'shared')
        .gte('transaction_date', monthStartStr)
        .lte('transaction_date', monthEndStr)
        .order('transaction_date', { ascending: false })

      // Fetch previous month data for surplus calculation
      // Only calculate surplus if previous month exists after account creation
      const prevMonthStart = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1)
      const prevMonthEnd = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 0)
      const accountCreatedMonth = new Date(createdAt.getFullYear(), createdAt.getMonth(), 1)
      
      // Only calculate surplus if the previous month is after or equal to account creation month
      if (prevMonthStart >= accountCreatedMonth) {
        const { data: prevMonthData } = await supabase
          .from('transactions')
          .select('amount, entry_type')
          .eq('household_id', profile.household_id)
          .eq('transaction_type', 'shared')
          .gte('transaction_date', prevMonthStart.toISOString().split('T')[0])
          .lte('transaction_date', prevMonthEnd.toISOString().split('T')[0])

        if (prevMonthData && prevMonthData.length > 0) {
          const prevIncome = prevMonthData.filter(t => t.entry_type === 'income').reduce((s, t) => s + Number(t.amount), 0)
          const prevExpenses = prevMonthData.filter(t => t.entry_type !== 'income').reduce((s, t) => s + Number(t.amount), 0)
          const surplus = (householdData.monthly_budget + prevIncome) - prevExpenses
          setPreviousMonthSurplus(surplus > 0 ? surplus : 0)
        } else {
          setPreviousMonthSurplus(0)
        }
      } else {
        setPreviousMonthSurplus(0)
      }

      if (transactionsData) {
        setTransactions(transactionsData.slice(0, 10))
        
        // Calculate debt balance (netting)
        // When a shared expense is paid from personal funds, 50% is owed to the payer
        if (householdProfiles && householdProfiles.length >= 2) {
          const debts: Record<string, number> = {}
          
          transactionsData.forEach((t: Transaction) => {
            if (t.payment_source === 'personal' && t.transaction_type === 'shared') {
              // The payer is owed 50% by the other person
              const debtAmount = Number(t.amount) / 2
              if (!debts[t.paid_by_user_id]) {
                debts[t.paid_by_user_id] = 0
              }
              debts[t.paid_by_user_id] += debtAmount
            }
          })

          // Calculate net debt between the two users
          const user1Id = householdProfiles[0].id
          const user2Id = householdProfiles[1].id
          const user1Debt = debts[user1Id] || 0 // Money owed TO user1
          const user2Debt = debts[user2Id] || 0 // Money owed TO user2
          
          const netDebt = user1Debt - user2Debt
          
          if (Math.abs(netDebt) > 0.01) {
            if (netDebt > 0) {
              // User2 owes User1
              setDebtBalance({
                amount: Math.abs(netDebt),
                owedTo: householdProfiles[0].display_name || 'Partenaire 1',
                owedToUserId: user1Id,
                owedBy: householdProfiles[1].display_name || 'Partenaire 2',
                owedByUserId: user2Id,
              })
            } else {
              // User1 owes User2
              setDebtBalance({
                amount: Math.abs(netDebt),
                owedTo: householdProfiles[1].display_name || 'Partenaire 2',
                owedToUserId: user2Id,
                owedBy: householdProfiles[0].display_name || 'Partenaire 1',
                owedByUserId: user1Id,
              })
            }
          } else {
            setDebtBalance(null)
          }
        }
      }
    } finally {
      setIsLoading(false)
    }
  }, [selectedMonth])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Calculate totals (Revenus - Depenses)
  const totalIncome = transactions
    .filter(t => t.entry_type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0)
  const totalExpenses = transactions
    .filter(t => t.entry_type !== 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0)
  const balance = totalIncome - totalExpenses
  const budget = household?.monthly_budget || 0

  // Calculate contributions per user (only expenses)
  const user1 = profiles[0]
  const user2 = profiles[1]
  const user1Contributions = transactions
    .filter(t => t.paid_by_user_id === user1?.id && t.entry_type !== 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0)
  const user2Contributions = transactions
    .filter(t => t.paid_by_user_id === user2?.id && t.entry_type !== 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0)

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const isCurrentMonth = 
    selectedMonth.getMonth() === new Date().getMonth() && 
    selectedMonth.getFullYear() === new Date().getFullYear()

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">{household?.name || 'Mon Foyer'}</h1>
          {isCurrentMonth && daysRemaining > 0 && (
            <p className="text-sm text-muted-foreground">{daysRemaining} jours restants</p>
          )}
        </div>
        <Button asChild size="icon" className="h-12 w-12 rounded-full shadow-lg">
          <Link href="/dashboard/transaction/new">
            <Plus className="h-6 w-6" />
            <span className="sr-only">Nouvelle transaction</span>
          </Link>
        </Button>
      </div>

      {/* Month Selector */}
      <div className="mb-6">
        <MonthSelector selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} minDate={accountCreatedAt} />
      </div>

      {/* Previous Month Surplus Alert */}
      {previousMonthSurplus > 0 && isCurrentMonth && (
        <Card className="mb-4 border-0 bg-success/10 shadow-sm">
          <CardContent className="py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-success" />
                <span className="text-sm font-medium text-foreground">
                  Surplus du mois precedent: <span className="text-success">+{previousMonthSurplus.toFixed(0)} EUR</span>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Budget Ring */}
      <Card className="mb-6 border-0 bg-card shadow-lg">
        <CardContent className="flex flex-col items-center py-8">
          <div className="relative">
            <BudgetRing spent={totalExpenses} budget={budget + totalIncome + (isCurrentMonth ? previousMonthSurplus : 0) + manualBudgetAdjustment} />
            <Button
              variant="ghost"
              size="icon"
              className="absolute -right-2 -top-2 h-8 w-8"
              onClick={() => setIsEditingBudget(!isEditingBudget)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </div>
          
          {/* Manual Budget Adjustment */}
          {isEditingBudget && (
            <div className="mt-4 w-full max-w-[200px]">
              <label className="text-xs text-muted-foreground">Ajustement manuel (EUR)</label>
              <Input
                type="number"
                value={manualBudgetAdjustment}
                onChange={(e) => setManualBudgetAdjustment(Number(e.target.value))}
                placeholder="0"
                className="mt-1 text-center"
              />
              <p className="mt-1 text-xs text-muted-foreground text-center">
                Budget total: {(budget + totalIncome + (isCurrentMonth ? previousMonthSurplus : 0) + manualBudgetAdjustment).toFixed(0)} EUR
              </p>
            </div>
          )}
          <div className="mt-4 grid grid-cols-3 gap-4 text-center w-full">
            <div>
              <p className="text-sm text-muted-foreground">Revenus</p>
              <p className="text-lg font-semibold text-success">+{totalIncome.toFixed(0)} EUR</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Depenses</p>
              <p className="text-lg font-semibold text-destructive">-{totalExpenses.toFixed(0)} EUR</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Solde</p>
              <p className={`text-lg font-semibold ${balance >= 0 ? 'text-success' : 'text-destructive'}`}>
                {balance >= 0 ? '+' : ''}{balance.toFixed(0)} EUR
              </p>
            </div>
          </div>
          {/* Deficit warning for past months */}
          {!isCurrentMonth && balance < 0 && (
            <div className="mt-3 rounded-lg bg-destructive/10 px-4 py-2">
              <p className="text-sm font-medium text-destructive">
                Deficit de {Math.abs(balance).toFixed(0)} EUR ce mois
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Debt Balance (Netting) */}
      {debtBalance && (
        <Card className="mb-6 border-0 bg-warning/10 shadow-lg">
          <CardContent className="py-4">
            <div className="flex items-center justify-center gap-3">
              <span className="font-medium text-foreground">
                {debtBalance.owedByUserId === currentUserId ? 'Tu dois' : `${debtBalance.owedBy} doit`}
              </span>
              <span className="rounded-full bg-warning/20 px-3 py-1 font-bold text-warning-foreground">
                {debtBalance.amount.toFixed(2)} EUR
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium text-foreground">
                {debtBalance.owedToUserId === currentUserId ? 'toi' : debtBalance.owedTo}
              </span>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Solde net des depenses communes payees avec livret personnel
            </p>
          </CardContent>
        </Card>
      )}

      {/* Contribution Balance */}
      {profiles.length >= 2 && (
        <Card className="mb-6 border-0 bg-card shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Equilibre des contributions</CardTitle>
          </CardHeader>
          <CardContent>
            <ContributionBar
              user1Name={user1?.display_name || 'Partenaire 1'}
              user2Name={user2?.display_name || 'Partenaire 2'}
              user1Amount={user1Contributions}
              user2Amount={user2Contributions}
            />
          </CardContent>
        </Card>
      )}

      {/* Recent Transactions */}
      <Card className="border-0 bg-transparent shadow-none">
        <CardHeader className="px-0 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Transactions recentes</CardTitle>
            <Link 
              href="/dashboard/planning" 
              className="text-sm font-medium text-primary hover:underline"
            >
              Voir tout
            </Link>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          <TransactionList
            transactions={transactions}
            profiles={profiles}
            currentUserId={currentUserId}
            showType={false}
          />
        </CardContent>
      </Card>
    </main>
  )
}
