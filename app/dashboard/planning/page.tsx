'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TransactionList } from '@/components/transaction-list'
import { Plus, RefreshCw, CalendarDays, Repeat } from 'lucide-react'
import Link from 'next/link'
import type { Household, Profile, Transaction, RecurringTemplate } from '@/lib/types'

export default function PlanningPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [futureTransactions, setFutureTransactions] = useState<Transaction[]>([])
  const [recurringTemplates, setRecurringTemplates] = useState<RecurringTemplate[]>([])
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

      // Get all shared transactions for current cycle
      const { data: transactionsData } = await supabase
        .from('transactions')
        .select('*')
        .eq('household_id', profile.household_id)
        .eq('transaction_type', 'shared')
        .eq('is_future', false)
        .gte('transaction_date', cycleStartDate)
        .order('transaction_date', { ascending: false })

      if (transactionsData) {
        setTransactions(transactionsData)
      }

      // Get future/planned transactions
      const { data: futureData } = await supabase
        .from('transactions')
        .select('*')
        .eq('household_id', profile.household_id)
        .eq('is_future', true)
        .order('transaction_date', { ascending: true })

      if (futureData) {
        setFutureTransactions(futureData)
      }

      // Get recurring templates
      const { data: recurringData } = await supabase
        .from('recurring_templates')
        .select('*')
        .eq('household_id', profile.household_id)
        .eq('is_active', true)
        .order('recurring_day', { ascending: true })

      if (recurringData) {
        setRecurringTemplates(recurringData)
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

  const totalSpent = transactions.reduce((sum, t) => sum + Number(t.amount), 0)
  const totalPlanned = futureTransactions.reduce((sum, t) => sum + Number(t.amount), 0)
  const totalRecurring = recurringTemplates.reduce((sum, t) => sum + Number(t.amount), 0)

  const handleDeleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id))
  }

  const handleDeleteFuture = (id: string) => {
    setFutureTransactions(prev => prev.filter(t => t.id !== id))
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
          <h1 className="text-xl font-bold text-foreground">Planning</h1>
          <p className="text-sm text-muted-foreground">Depenses communes du mois</p>
        </div>
        <Button asChild size="icon" className="h-12 w-12 rounded-full shadow-lg">
          <Link href="/dashboard/transaction/new">
            <Plus className="h-6 w-6" />
            <span className="sr-only">Nouvelle transaction</span>
          </Link>
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <Card className="border-0 bg-card shadow-sm">
          <CardContent className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Depense</p>
            <p className="text-lg font-bold text-foreground">{totalSpent.toFixed(0)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-card shadow-sm">
          <CardContent className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Planifie</p>
            <p className="text-lg font-bold text-foreground">{totalPlanned.toFixed(0)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-card shadow-sm">
          <CardContent className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Recurrent</p>
            <p className="text-lg font-bold text-foreground">{totalRecurring.toFixed(0)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="current" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="current">Actuel</TabsTrigger>
          <TabsTrigger value="planned">Planifie</TabsTrigger>
          <TabsTrigger value="recurring">Recurrent</TabsTrigger>
        </TabsList>

        <TabsContent value="current" className="mt-4">
          <TransactionList
            transactions={transactions}
            profiles={profiles}
            currentUserId={currentUserId}
            showType={false}
            allowDelete={true}
            allowEdit={true}
            onDelete={handleDeleteTransaction}
          />
        </TabsContent>

        <TabsContent value="planned" className="mt-4">
          {futureTransactions.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-8">
                <CalendarDays className="mb-2 h-10 w-10 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Aucune depense planifiee</p>
                <Button asChild variant="link" className="mt-2">
                  <Link href="/dashboard/transaction/new?future=true">
                    Planifier une depense
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <TransactionList
              transactions={futureTransactions}
              profiles={profiles}
              currentUserId={currentUserId}
              allowDelete={true}
              allowEdit={true}
              onDelete={handleDeleteFuture}
            />
          )}
        </TabsContent>

        <TabsContent value="recurring" className="mt-4">
          {recurringTemplates.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-8">
                <Repeat className="mb-2 h-10 w-10 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Aucune depense recurrente</p>
                <Button asChild variant="link" className="mt-2">
                  <Link href="/dashboard/transaction/new?recurring=true">
                    Ajouter une depense recurrente
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {recurringTemplates.map((template) => (
                <Card key={template.id} className="border-0 shadow-sm">
                  <CardContent className="flex items-center justify-between p-3">
                    <div>
                      <p className="font-medium text-card-foreground">{template.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Le {template.recurring_day} de chaque mois - {template.category}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-card-foreground">{template.amount.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">EUR</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </main>
  )
}
