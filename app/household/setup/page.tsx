'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Wallet, Home, Users } from 'lucide-react'
import Link from 'next/link'

export default function HouseholdSetupPage() {
  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Wallet className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-xl font-bold text-foreground">DUO-BALANCE</h1>
          <p className="mt-2 text-muted-foreground">Configurez votre foyer</p>
        </div>

        <div className="space-y-4">
          <Card className="cursor-pointer transition-all hover:border-primary hover:shadow-md">
            <Link href="/household/create">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Home className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Creer un foyer</CardTitle>
                    <CardDescription>
                      Demarrez un nouveau foyer et invitez votre partenaire
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer transition-all hover:border-primary hover:shadow-md">
            <Link href="/household/join">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent">
                    <Users className="h-6 w-6 text-accent-foreground" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Rejoindre un foyer</CardTitle>
                    <CardDescription>
                      Utilisez un code d&apos;invitation pour rejoindre
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Link>
          </Card>
        </div>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          Vous pourrez toujours modifier ces parametres plus tard
        </p>
      </div>
    </div>
  )
}
