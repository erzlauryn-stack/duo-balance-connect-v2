'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, Copy, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import type { Household } from '@/lib/types'

export default function HouseholdCreatedPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    // First try to get from localStorage (set during creation)
    const storedHousehold = localStorage.getItem('newHousehold')
    if (storedHousehold) {
      try {
        const parsed = JSON.parse(storedHousehold)
        setHousehold({
          id: '',
          name: parsed.name,
          join_code: parsed.joinCode,
          pin_code: parsed.pinCode,
          monthly_budget: 1800,
          cycle_start_day: 1,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        localStorage.removeItem('newHousehold')
        return
      } catch {
        // Continue to fetch from DB
      }
    }

    // Fallback: fetch from database
    const fetchHousehold = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('household_id')
          .eq('id', user.id)
          .single()
        
        if (profile?.household_id) {
          const { data: householdData } = await supabase
            .from('households')
            .select('*')
            .eq('id', profile.household_id)
            .single()
          
          if (householdData) {
            setHousehold(householdData)
          }
        }
      }
    }

    fetchHousehold()
  }, [])

  const copyInviteCode = () => {
    if (household) {
      navigator.clipboard.writeText(household.join_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
            <CheckCircle className="h-8 w-8 text-success" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Foyer cree !</h1>
          <p className="mt-2 text-muted-foreground">
            Partagez le code d&apos;invitation avec votre partenaire
          </p>
        </div>

        {household && (
          <Card className="mb-6">
            <CardHeader className="text-center">
              <CardTitle>{household.name}</CardTitle>
              <CardDescription>Code d&apos;invitation</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="flex items-center justify-center gap-2 rounded-lg bg-muted p-4">
                  <span className="font-mono text-2xl font-bold tracking-widest text-foreground">
                    {household.join_code}
                  </span>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={copyInviteCode}
                    className="shrink-0"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                {copied && (
                  <p className="mt-2 text-center text-sm text-success">
                    Code copie !
                  </p>
                )}
              </div>
              <div className="rounded-lg bg-muted/50 p-3 text-center">
                <p className="text-sm text-muted-foreground">
                  Code PIN: <span className="font-mono font-bold">{household.pin_code}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Votre partenaire en aura besoin pour rejoindre
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <Button asChild className="w-full gap-2">
          <Link href="/dashboard">
            Acceder au tableau de bord
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  )
}
