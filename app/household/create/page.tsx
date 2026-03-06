'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Wallet, ArrowLeft, Home } from 'lucide-react'
import Link from 'next/link'

function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

function generatePinCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString()
}

export default function CreateHouseholdPage() {
  const [householdName, setHouseholdName] = useState('')
  const [monthlyBudget, setMonthlyBudget] = useState('1800')
  const [cycleStartDay, setCycleStartDay] = useState('1')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Non authentifie')

      // Create household first
      const joinCode = generateJoinCode()
      const pinCode = generatePinCode()
      
      const { data: household, error: householdError } = await supabase
        .from('households')
        .insert({
          name: householdName || 'Mon Foyer',
          join_code: joinCode,
          pin_code: pinCode,
          monthly_budget: parseFloat(monthlyBudget) || 1800,
          cycle_start_day: parseInt(cycleStartDay) || 1,
        })
        .select()
        .single()

      if (householdError) throw new Error(`Erreur creation foyer: ${householdError.message}`)

      // Check if profile exists
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single()

      if (existingProfile) {
        // Update existing profile
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            household_id: household.id,
            is_household_admin: true,
          })
          .eq('id', user.id)

        if (updateError) throw new Error(`Erreur mise a jour profil: ${updateError.message}`)
      } else {
        // Create profile if it doesn't exist (fallback)
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            email: user.email,
            display_name: user.email?.split('@')[0] || 'Utilisateur',
            household_id: household.id,
            is_household_admin: true,
          })

        if (insertError) throw new Error(`Erreur creation profil: ${insertError.message}`)
      }

      // Store household info for the next page
      localStorage.setItem('newHousehold', JSON.stringify({
        joinCode,
        pinCode,
        name: householdName || 'Mon Foyer'
      }))

      router.push('/household/created')
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'Une erreur est survenue')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-svh w-full flex-col bg-background">
      <div className="p-4">
        <Link 
          href="/household/setup" 
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </Link>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Home className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Creer un foyer</h1>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Configuration</CardTitle>
              <CardDescription>
                Parametrez votre foyer et votre budget mensuel
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate}>
                <div className="flex flex-col gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="householdName">Nom du foyer</Label>
                    <Input
                      id="householdName"
                      type="text"
                      placeholder="Notre Foyer"
                      value={householdName}
                      onChange={(e) => setHouseholdName(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="monthlyBudget">Budget mensuel (EUR)</Label>
                    <Input
                      id="monthlyBudget"
                      type="number"
                      min="0"
                      step="50"
                      placeholder="1800"
                      required
                      value={monthlyBudget}
                      onChange={(e) => setMonthlyBudget(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Montant total a depenser par mois
                    </p>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="cycleStartDay">Jour de debut du cycle</Label>
                    <Input
                      id="cycleStartDay"
                      type="number"
                      min="1"
                      max="28"
                      placeholder="1"
                      required
                      value={cycleStartDay}
                      onChange={(e) => setCycleStartDay(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Le jour du mois ou le budget se reinitialise (1-28)
                    </p>
                  </div>
                  {error && (
                    <p className="text-sm text-destructive">{error}</p>
                  )}
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'Creation...' : 'Creer le foyer'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
