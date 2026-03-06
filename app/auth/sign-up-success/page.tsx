import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Mail, Wallet } from 'lucide-react'
import Link from 'next/link'

export default function SignUpSuccessPage() {
  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Wallet className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-xl font-bold text-foreground">DUO-BALANCE</h1>
        </div>
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
              <Mail className="h-8 w-8 text-success" />
            </div>
            <CardTitle className="text-2xl">Verifiez votre email</CardTitle>
            <CardDescription>
              Nous vous avons envoye un lien de confirmation
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="mb-6 text-sm text-muted-foreground">
              Cliquez sur le lien dans l&apos;email pour activer votre compte et 
              commencer a utiliser DUO-BALANCE CONNECT.
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link href="/auth/login">
                Retour a la connexion
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
