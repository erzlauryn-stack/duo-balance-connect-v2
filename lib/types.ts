export interface Household {
  id: string
  name: string
  join_code: string
  pin_code: string
  monthly_budget: number
  cycle_start_day: number
  created_at: string
  updated_at: string
}

export interface Profile {
  id: string
  email: string | null
  display_name: string | null
  household_id: string | null
  is_household_admin: boolean
  created_at: string
  updated_at: string
}

export interface Transaction {
  id: string
  household_id: string
  user_id: string
  paid_by_user_id: string
  title: string
  amount: number
  entry_type: 'expense' | 'income'
  transaction_type: 'private' | 'shared'
  payment_source: 'common' | 'personal'
  category: string
  transaction_date: string
  is_recurring: boolean
  recurring_day: number | null
  is_future: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export interface RecurringTemplate {
  id: string
  household_id: string
  user_id: string
  paid_by_user_id: string
  title: string
  amount: number
  entry_type: 'expense' | 'income'
  transaction_type: 'private' | 'shared'
  payment_source: 'common' | 'personal'
  category: string
  recurring_day: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CustomCategory {
  id: string
  household_id: string
  name: string
  icon: string
  color: string
  created_at: string
}

export interface DebtBalance {
  amount: number
  owedTo: string
  owedToUserId: string
  owedBy: string
  owedByUserId: string
}

export const CATEGORIES = [
  'Alimentation',
  'Logement',
  'Transport',
  'Sante',
  'Loisirs',
  'Shopping',
  'Abonnements',
  'Epargne',
  'Autre',
] as const

export type Category = (typeof CATEGORIES)[number]
