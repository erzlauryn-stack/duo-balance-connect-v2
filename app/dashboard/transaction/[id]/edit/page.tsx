'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { CATEGORIES } from '@/lib/types'
import type { Profile, CustomCategory, Transaction } from '@/lib/types'

export default function EditTransactionPage() {
  const router = useRouter()
  const params = useParams()
  const transactionId = params.id as string

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [isFetching, setIsFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([])
  const [transaction, setTransaction] = useState<Transaction | null>(null)

  // Form state
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [entryType, setEntryType] = useState<'expense' | 'income'>('expense')
  const [category, setCategory] = useState('Autre')
  const [transactionType, setTransactionType] = useState<'shared' | 'private'>('shared')
  const [paymentSource, setPaymentSource] = useState<'common' | 'personal'>('common')
  const [paidByUserId, setPaidByUserId] = useState('')
  const [transactionDate, setTransactionDate] = useState('')
  const [notes, setNotes] = useState('')

  const fetchData = useCallback(async () => {
    const supabase = createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setCurrentUserId(user.id)

    // Fetch the transaction
    const { data: transactionData, error: transactionError } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .single()

    if (transactionError || !transactionData) {
      setError('Transaction introuvable')
      setIsFetching(false)
      return
    }

    setTransaction(transactionData)
    
    // Populate form
    setTitle(transactionData.title)
    setAmount(transactionData.amount.toString())
    setEntryType(transactionData.entry_type || 'expense')
    setCategory(transactionData.category)
    setTransactionType(transactionData.transaction_type)
    setPaymentSource(transactionData.payment_source || 'common')
    setPaidByUserId(transactionData.paid_by_user_id)
    setTransactionDate(transactionData.transaction_date)
    setNotes(transactionData.notes || '')

    // Fetch profiles
    const { data: profile } = await supabase
      .from('profiles')
      .select('household_id')
      .eq('id', user.id)
      .single()

    if (profile?.household_id) {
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
    }

    setIsFetching(false)
  }, [transactionId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      const { error: updateError } = await supabase
        .from('transactions')
        .update({
          title,
          amount: parseFloat(amount),
          entry_type: entryType,
          transaction_type: transactionType,
          payment_source: paymentSource,
          category,
          paid_by_user_id: paidByUserId,
          transaction_date: transactionDate,
          notes: notes || null,
        })
        .eq('id', transactionId)

      if (updateError) throw updateError

      router.push(transactionType === 'private' ? '/dashboard/ledger' : '/dashboard/planning')
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'Une erreur est survenue')
    } finally {
      setIsLoading(false)
    }
  }

  if (isFetching) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!transaction) {
    return (
      <main className="mx-auto max-w-md px-4 py-6">
        <div className="text-center">
          <p className="text-muted-foreground">{error || 'Transaction introuvable'}</p>
          <Link href="/dashboard" className="mt-4 inline-block text-primary hover:underline">
            Retour au dashboard
          </Link>
        </div>
      </main>
    )
  }

  // Check if user can edit this transaction
  const canEdit = transaction.user_id === currentUserId

  if (!canEdit) {
    return (
      <main className="mx-auto max-w-md px-4 py-6">
        <div className="text-center">
          <p className="text-muted-foreground">Vous ne pouvez modifier que vos propres transactions</p>
          <Link href="/dashboard" className="mt-4 inline-block text-primary hover:underline">
            Retour au dashboard
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <div className="mb-6">
        <Link 
          href="/dashboard/planning" 
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </Link>
      </div>

      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle>Modifier la transaction</CardTitle>
          <CardDescription>
            Ajustez les details de cette transaction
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
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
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
              {isLoading ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
