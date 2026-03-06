'use client'

import { useEffect, useState, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { CATEGORIES } from '@/lib/types'
import type { Profile, CustomCategory } from '@/lib/types'

function NewTransactionForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isFuture = searchParams.get('future') === 'true'
  const isRecurring = searchParams.get('recurring') === 'true'

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [householdId, setHouseholdId] = useState<string>('')
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([])
  const [showNewCategory, setShowNewCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')

  // Form state
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [entryType, setEntryType] = useState<'expense' | 'income'>('expense')
  const [category, setCategory] = useState('Autre')
  const [transactionType, setTransactionType] = useState<'shared' | 'private'>('shared')
  const [paymentSource, setPaymentSource] = useState<'common' | 'personal'>('common')
  const [paidByUserId, setPaidByUserId] = useState('')
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().split('T')[0])
  const [isRecurringTransaction, setIsRecurringTransaction] = useState(isRecurring)
  const [recurringDay, setRecurringDay] = useState('1')
  const [isFutureTransaction, setIsFutureTransaction] = useState(isFuture)
  const [notes, setNotes] = useState('')

  const fetchData = useCallback(async () => {
    const supabase = createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setCurrentUserId(user.id)
    setPaidByUserId(user.id)

    const { data: profile } = await supabase
      .from('profiles')
      .select('household_id')
      .eq('id', user.id)
      .single()

    if (!profile?.household_id) return
    setHouseholdId(profile.household_id)

    const { data: householdProfiles } = await supabase
      .from('profiles')
      .select('*')
      .eq('household_id', profile.household_id)

    if (householdProfiles) {
      setProfiles(householdProfiles)
    }

    // Fetch custom categories
    const { data: categories } = await supabase
      .from('custom_categories')
      .select('*')
      .eq('household_id', profile.household_id)
    
    if (categories) {
      setCustomCategories(categories)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim() || !householdId) return
    
    const supabase = createClient()
    const { data, error } = await supabase
      .from('custom_categories')
      .insert({
        household_id: householdId,
        name: newCategoryName.trim(),
      })
      .select()
      .single()

    if (!error && data) {
      setCustomCategories([...customCategories, data])
      setCategory(data.name)
      setNewCategoryName('')
      setShowNewCategory(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      if (isRecurringTransaction && !isFutureTransaction) {
        // Create recurring template
        const { error: templateError } = await supabase
          .from('recurring_templates')
          .insert({
            household_id: householdId,
            user_id: currentUserId,
            paid_by_user_id: paidByUserId,
            title,
            amount: parseFloat(amount),
            entry_type: entryType,
            transaction_type: transactionType,
            payment_source: paymentSource,
            category,
            recurring_day: parseInt(recurringDay),
          })

        if (templateError) throw templateError
      } else {
        // Create transaction
        const { error: transactionError } = await supabase
          .from('transactions')
          .insert({
            household_id: householdId,
            user_id: currentUserId,
            paid_by_user_id: paidByUserId,
            title,
            amount: parseFloat(amount),
            entry_type: entryType,
            transaction_type: transactionType,
            payment_source: paymentSource,
            category,
            transaction_date: transactionDate,
            is_recurring: isRecurringTransaction,
            recurring_day: isRecurringTransaction ? parseInt(recurringDay) : null,
            is_future: isFutureTransaction,
            notes: notes || null,
          })

        if (transactionError) throw transactionError
      }

      router.push(transactionType === 'private' ? '/dashboard/ledger' : '/dashboard/planning')
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'Une erreur est survenue')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <div className="mb-6">
        <Link 
          href="/dashboard" 
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </Link>
      </div>

      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle>Nouvelle transaction</CardTitle>
          <CardDescription>
            Ajoutez une depense ou un revenu
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Entry Type Toggle */}
            <div className="grid gap-2">
              <Label>Type</Label>
              <div className="flex rounded-lg bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setEntryType('expense')}
                  className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                    entryType === 'expense'
                      ? 'bg-destructive text-destructive-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Depense
                </button>
                <button
                  type="button"
                  onClick={() => setEntryType('income')}
                  className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                    entryType === 'income'
                      ? 'bg-success text-success-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Revenu
                </button>
              </div>
            </div>

            {/* Title */}
            <div className="grid gap-2">
              <Label htmlFor="title">Description</Label>
              <Input
                id="title"
                type="text"
                placeholder="Courses, Restaurant..."
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* Amount */}
            <div className="grid gap-2">
              <Label htmlFor="amount">Montant (EUR)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            {/* Category */}
            <div className="grid gap-2">
              <Label>Categorie</Label>
              {showNewCategory ? (
                <div className="flex gap-2">
                  <Input
                    placeholder="Nom de la categorie"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                  />
                  <Button type="button" size="sm" onClick={handleCreateCategory}>
                    Ajouter
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setShowNewCategory(false)}>
                    Annuler
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                      {customCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.name}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button type="button" size="sm" variant="outline" onClick={() => setShowNewCategory(true)}>
                    +
                  </Button>
                </div>
              )}
            </div>

            {/* Transaction Type */}
            <div className="grid gap-2">
              <Label>Type de depense</Label>
              <Select 
                value={transactionType} 
                onValueChange={(v) => setTransactionType(v as 'shared' | 'private')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="shared">Commune (partagee)</SelectItem>
                  <SelectItem value="private">Personnelle</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Payment Source */}
            {transactionType === 'shared' && (
              <div className="grid gap-2">
                <Label>Source de paiement</Label>
                <Select value={paymentSource} onValueChange={(v) => setPaymentSource(v as 'common' | 'personal')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="common">Compte commun</SelectItem>
                    <SelectItem value="personal">Livret personnel</SelectItem>
                  </SelectContent>
                </Select>
                {paymentSource === 'personal' && (
                  <p className="text-xs text-muted-foreground">
                    Une dette de 50% sera calculee envers votre partenaire
                  </p>
                )}
              </div>
            )}

            {/* Paid By */}
            {transactionType === 'shared' && profiles.length > 1 && (
              <div className="grid gap-2">
                <Label>Paye par</Label>
                <Select value={paidByUserId} onValueChange={setPaidByUserId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        {profile.display_name || profile.email}
                        {profile.id === currentUserId && ' (vous)'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Date */}
            <div className="grid gap-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
              />
            </div>

            {/* Future Transaction */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Depense planifiee</Label>
                <p className="text-xs text-muted-foreground">
                  Marquer comme depense future
                </p>
              </div>
              <Switch
                checked={isFutureTransaction}
                onCheckedChange={setIsFutureTransaction}
              />
            </div>

            {/* Recurring */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Depense recurrente</Label>
                <p className="text-xs text-muted-foreground">
                  Se repete chaque mois
                </p>
              </div>
              <Switch
                checked={isRecurringTransaction}
                onCheckedChange={setIsRecurringTransaction}
              />
            </div>

            {isRecurringTransaction && (
              <div className="grid gap-2">
                <Label htmlFor="recurringDay">Jour du mois</Label>
                <Input
                  id="recurringDay"
                  type="number"
                  min="1"
                  max="28"
                  required
                  value={recurringDay}
                  onChange={(e) => setRecurringDay(e.target.value)}
                />
              </div>
            )}

            {/* Notes */}
            <div className="grid gap-2">
              <Label htmlFor="notes">Notes (optionnel)</Label>
              <Input
                id="notes"
                type="text"
                placeholder="Details supplementaires..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}

export default function NewTransactionPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-svh items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    }>
      <NewTransactionForm />
    </Suspense>
  )
}
