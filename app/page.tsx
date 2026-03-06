'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Wallet, Users, PieChart, ArrowRight } from 'lucide-react'
import Link from 'next/link'

export default function LandingPage() {
  return (
    <main className="min-h-svh bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/20" />
        <div className="relative mx-auto max-w-5xl px-6 py-20 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
            <Wallet className="h-4 w-4" />
            Gestion de budget simplifiee
          </div>
          <h1 className="mb-6 text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl text-balance">
            <span className="text-primary">DUO-BALANCE</span>
            <br />
            CONNECT
          </h1>
          <p className="mx-auto mb-10 max-w-2xl text-lg text-muted-foreground text-pretty">
            Gerez votre budget en couple avec equilibre et transparence. 
            Suivez vos depenses partagees et personnelles, planifiez ensemble, 
            et gardez le controle de vos finances.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="gap-2">
              <Link href="/auth/sign-up">
                Commencer gratuitement
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/auth/login">
                Se connecter
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-2xl font-bold text-foreground sm:text-3xl">
            Tout ce dont vous avez besoin
          </h2>
          <p className="text-muted-foreground">
            Une solution complete pour gerer vos finances a deux
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="border-0 bg-card shadow-lg">
            <CardContent className="pt-6">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-card-foreground">Foyer Connecte</h3>
              <p className="text-sm text-muted-foreground">
                Creez votre foyer et invitez votre partenaire avec un code unique. 
                Synchronisation en temps reel.
              </p>
            </CardContent>
          </Card>
          <Card className="border-0 bg-card shadow-lg">
            <CardContent className="pt-6">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Wallet className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-card-foreground">Depenses Separees</h3>
              <p className="text-sm text-muted-foreground">
                Distinguez les depenses communes des depenses personnelles. 
                Chacun garde sa liberte.
              </p>
            </CardContent>
          </Card>
          <Card className="border-0 bg-card shadow-lg">
            <CardContent className="pt-6">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <PieChart className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-card-foreground">Vision Claire</h3>
              <p className="text-sm text-muted-foreground">
                Visualisez votre budget restant, vos contributions et votre 
                equilibre de couple en un coup d&apos;oeil.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary/5 px-6 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="mb-4 text-2xl font-bold text-foreground sm:text-3xl">
            Pret a equilibrer vos finances ?
          </h2>
          <p className="mb-8 text-muted-foreground">
            Rejoignez les couples qui gerent leur budget sereinement
          </p>
          <Button asChild size="lg" className="gap-2">
            <Link href="/auth/sign-up">
              Creer mon compte
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-background px-6 py-8">
        <div className="mx-auto max-w-5xl text-center text-sm text-muted-foreground">
          <p>DUO-BALANCE CONNECT - Gestion de budget pour couples</p>
        </div>
      </footer>
    </main>
  )
}
