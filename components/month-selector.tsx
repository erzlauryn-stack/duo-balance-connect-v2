'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface MonthSelectorProps {
  selectedMonth: Date
  onMonthChange: (date: Date) => void
  minDate?: Date | null
}

const MONTH_NAMES = [
  'Janvier', 'Fevrier', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Aout', 'Septembre', 'Octobre', 'Novembre', 'Decembre'
]

export function MonthSelector({ selectedMonth, onMonthChange, minDate }: MonthSelectorProps) {
  const currentMonth = new Date()
  const isCurrentMonth = 
    selectedMonth.getMonth() === currentMonth.getMonth() && 
    selectedMonth.getFullYear() === currentMonth.getFullYear()

  // Check if we can go to previous month (not before account creation)
  const canGoPrevious = () => {
    if (!minDate) return true
    const prevMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1)
    const minMonth = new Date(minDate.getFullYear(), minDate.getMonth(), 1)
    return prevMonth >= minMonth
  }

  const goToPreviousMonth = () => {
    if (!canGoPrevious()) return
    const newDate = new Date(selectedMonth)
    newDate.setMonth(newDate.getMonth() - 1)
    onMonthChange(newDate)
  }

  const goToNextMonth = () => {
    const newDate = new Date(selectedMonth)
    newDate.setMonth(newDate.getMonth() + 1)
    // Don't allow going beyond current month
    if (newDate <= currentMonth) {
      onMonthChange(newDate)
    }
  }

  const monthName = MONTH_NAMES[selectedMonth.getMonth()]
  const year = selectedMonth.getFullYear()

  return (
    <div className="flex items-center justify-center gap-2 py-3 px-4 bg-card rounded-lg shadow-sm">
      <Button
        variant="ghost"
        size="icon"
        onClick={goToPreviousMonth}
        disabled={!canGoPrevious()}
        className="h-8 w-8"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      
      <div className="min-w-[140px] text-center">
        <p className="font-semibold text-foreground">{monthName} {year}</p>
        {!isCurrentMonth && (
          <button
            onClick={() => onMonthChange(new Date())}
            className="text-xs text-primary hover:underline"
          >
            Revenir au mois actuel
          </button>
        )}
      </div>
      
      <Button
        variant="ghost"
        size="icon"
        onClick={goToNextMonth}
        disabled={isCurrentMonth}
        className="h-8 w-8"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}
