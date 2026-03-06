'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowLeft, Users } from 'lucide-react'
import Link from 'next/link'

export default function JoinHouseholdPage() {
  const [joinCode, setJoinCode] = useState('')
  const [pinCode, setPinCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Non authentifie')

      // Find household by join code
      const { data: household, error: householdError } = await supabase
        .from('households')
        .select('*')
        .eq('join_code', joinCode.toUpperCase())
        .single()

      if (householdError || !household) {
        throw new Error('Code d\'invitation invalide')
      }

      // Verify PIN
      if (household.pin_code !== pinCode) {
        throw new Error('Code PIN incorrect')
      }

      // Update profile with household
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          household_id: household.id,
          is_household_admin: false,
        })
        .eq('id', user.id)

      if (profileError) throw profileError

      router.push('/dashboard')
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
            <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent">
              <Users className="h-6 w-6 text-accent-foreground" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Rejoindre un foyer</h1>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Invitation</CardTitle>
              <CardDescription>
                Entrez le code d&apos;invitation et le PIN fournis par votre partenaire
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleJoin}>
                <div className="flex flex-col gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="joinCode">Code d&apos;invitation</Label>
                    <Input
                      id="joinCode"
                      type="text"
                      placeholder="ABCD1234"
                      required
                      className="font-mono uppercase tracking-widest"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="pinCode">Code PIN</Label>
                    <Input
                      id="pinCode"
                      type="text"
                      inputMode="numeric"
                      placeholder="0000"
                      required
                      className="font-mono tracking-widest"
                      maxLength={4}
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  {error && (
                    <p className="text-sm text-destructive">{error}</p>
                  )}
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'Verification...' : 'Rejoindre le foyer'}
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
