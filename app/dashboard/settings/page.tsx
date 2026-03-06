'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { RefreshCw, User, Home, Copy, LogOut, Share2 } from 'lucide-react'
import type { Household, Profile } from '@/lib/types'

export default function SettingsPage() {
  const router = useRouter()
  const [household, setHousehold] = useState<Household | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [partners, setPartners] = useState<Profile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  // Form state
  const [displayName, setDisplayName] = useState('')
  const [householdName, setHouseholdName] = useState('')
  const [monthlyBudget, setMonthlyBudget] = useState('')
  const [cycleStartDay, setCycleStartDay] = useState('')

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    const supabase = createClient()
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*, households(*)')
        .eq('id', user.id)
        .single()

      if (!profileData) return

      setProfile(profileData)
      setDisplayName(profileData.display_name || '')

      if (profileData.household_id) {
        const householdData = profileData.households as unknown as Household
        setHousehold(householdData)
        setHouseholdName(householdData.name)
        setMonthlyBudget(householdData.monthly_budget.toString())
        setCycleStartDay(householdData.cycle_start_day.toString())

        // Get partners
        const { data: householdProfiles } = await supabase
          .from('profiles')
          .select('*')
          .eq('household_id', profileData.household_id)
          .neq('id', user.id)

        if (householdProfiles) {
          setPartners(householdProfiles)
        }
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSaveProfile = async () => {
    if (!profile) return
    setIsSaving(true)

    const supabase = createClient()
    
    try {
      await supabase
        .from('profiles')
        .update({ display_name: displayName })
        .eq('id', profile.id)

      if (household && profile.is_household_admin) {
        await supabase
          .from('households')
          .update({
            name: householdName,
            monthly_budget: parseFloat(monthlyBudget),
            cycle_start_day: parseInt(cycleStartDay),
          })
          .eq('id', household.id)
      }

      fetchData()
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  const copyInviteCode = () => {
    if (household) {
      navigator.clipboard.writeText(household.join_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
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
      <div className="mb-6">
        <h1 className="text-xl font-bold text-foreground">Reglages</h1>
        <p className="text-sm text-muted-foreground">Parametres du compte et du foyer</p>
      </div>

      {/* Profile Settings */}
      <Card className="mb-6 border-0 shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Mon Profil</CardTitle>
              <CardDescription>{profile?.email}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="displayName">Prenom / Pseudo</Label>
            <Input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Household Settings */}
      {household && (
        <Card className="mb-6 border-0 shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <Home className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base">Mon Foyer</CardTitle>
                <CardDescription>
                  {partners.length > 0 
                    ? `Avec ${partners.map(p => p.display_name).join(', ')}` 
                    : 'En attente de partenaire'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {profile?.is_household_admin && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="householdName">Nom du foyer</Label>
                  <Input
                    id="householdName"
                    type="text"
                    value={householdName}
                    onChange={(e) => setHouseholdName(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="budget">Budget mensuel (EUR)</Label>
                  <Input
                    id="budget"
                    type="number"
                    min="0"
                    step="50"
                    value={monthlyBudget}
                    onChange={(e) => setMonthlyBudget(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cycleDay">Jour de debut du cycle</Label>
                  <Input
                    id="cycleDay"
                    type="number"
                    min="1"
                    max="28"
                    value={cycleStartDay}
                    onChange={(e) => setCycleStartDay(e.target.value)}
                  />
                </div>
                <Separator />
              </>
            )}

            {/* Invite Code */}
            <div className="space-y-2">
              <Label>Code d&apos;invitation</Label>
              <div className="flex items-center gap-2">
                <div className="flex-1 rounded-lg bg-muted p-3">
                  <span className="font-mono text-lg font-bold tracking-widest">
                    {household.join_code}
                  </span>
                </div>
                <Button variant="outline" size="icon" onClick={copyInviteCode}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              {copied && (
                <p className="text-sm text-success">Code copie !</p>
              )}
              <p className="text-xs text-muted-foreground">
                PIN: <span className="font-mono font-bold">{household.pin_code}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Save Button */}
      <Button 
        onClick={handleSaveProfile} 
        className="mb-4 w-full"
        disabled={isSaving}
      >
        {isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}
      </Button>

      {/* Logout */}
      <Button 
        variant="outline" 
        onClick={handleLogout}
        className="w-full gap-2"
      >
        <LogOut className="h-4 w-4" />
        Se deconnecter
      </Button>
    </main>
  )
}
