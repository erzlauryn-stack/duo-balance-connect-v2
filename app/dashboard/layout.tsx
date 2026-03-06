import { BottomNavigation } from '@/components/bottom-navigation'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-svh bg-background pb-20">
      {children}
      <BottomNavigation />
    </div>
  )
}
