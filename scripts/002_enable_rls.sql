-- Enable Row Level Security for all tables
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_templates ENABLE ROW LEVEL SECURITY;

-- HOUSEHOLDS POLICIES
-- Users can view households they belong to
DROP POLICY IF EXISTS "households_select" ON public.households;
CREATE POLICY "households_select" ON public.households
  FOR SELECT USING (
    id IN (SELECT household_id FROM public.profiles WHERE id = auth.uid())
  );

-- Users can update their household if they are admin
DROP POLICY IF EXISTS "households_update" ON public.households;
CREATE POLICY "households_update" ON public.households
  FOR UPDATE USING (
    id IN (SELECT household_id FROM public.profiles WHERE id = auth.uid() AND is_household_admin = TRUE)
  );

-- Any authenticated user can create a household
DROP POLICY IF EXISTS "households_insert" ON public.households;
CREATE POLICY "households_insert" ON public.households
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- PROFILES POLICIES
-- Users can view their own profile
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- Users can view profiles in their household (for display names)
DROP POLICY IF EXISTS "profiles_select_household" ON public.profiles;
CREATE POLICY "profiles_select_household" ON public.profiles
  FOR SELECT USING (
    household_id IN (SELECT household_id FROM public.profiles WHERE id = auth.uid() AND household_id IS NOT NULL)
  );

-- Users can insert their own profile
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Users can update their own profile
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- TRANSACTIONS POLICIES
-- Users can view their own private transactions
DROP POLICY IF EXISTS "transactions_select_own_private" ON public.transactions;
CREATE POLICY "transactions_select_own_private" ON public.transactions
  FOR SELECT USING (
    user_id = auth.uid() AND transaction_type = 'private'
  );

-- Users can view shared transactions in their household
DROP POLICY IF EXISTS "transactions_select_shared" ON public.transactions;
CREATE POLICY "transactions_select_shared" ON public.transactions
  FOR SELECT USING (
    transaction_type = 'shared' AND
    household_id IN (SELECT household_id FROM public.profiles WHERE id = auth.uid() AND household_id IS NOT NULL)
  );

-- Users can insert transactions
DROP POLICY IF EXISTS "transactions_insert" ON public.transactions;
CREATE POLICY "transactions_insert" ON public.transactions
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    household_id IN (SELECT household_id FROM public.profiles WHERE id = auth.uid())
  );

-- Users can update their own transactions
DROP POLICY IF EXISTS "transactions_update_own" ON public.transactions;
CREATE POLICY "transactions_update_own" ON public.transactions
  FOR UPDATE USING (user_id = auth.uid());

-- Users can delete their own transactions
DROP POLICY IF EXISTS "transactions_delete_own" ON public.transactions;
CREATE POLICY "transactions_delete_own" ON public.transactions
  FOR DELETE USING (user_id = auth.uid());

-- RECURRING TEMPLATES POLICIES
-- Users can view their own recurring templates
DROP POLICY IF EXISTS "recurring_select_own" ON public.recurring_templates;
CREATE POLICY "recurring_select_own" ON public.recurring_templates
  FOR SELECT USING (user_id = auth.uid());

-- Users can view shared recurring templates in their household
DROP POLICY IF EXISTS "recurring_select_shared" ON public.recurring_templates;
CREATE POLICY "recurring_select_shared" ON public.recurring_templates
  FOR SELECT USING (
    transaction_type = 'shared' AND
    household_id IN (SELECT household_id FROM public.profiles WHERE id = auth.uid() AND household_id IS NOT NULL)
  );

-- Users can insert recurring templates
DROP POLICY IF EXISTS "recurring_insert" ON public.recurring_templates;
CREATE POLICY "recurring_insert" ON public.recurring_templates
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    household_id IN (SELECT household_id FROM public.profiles WHERE id = auth.uid())
  );

-- Users can update their own recurring templates
DROP POLICY IF EXISTS "recurring_update_own" ON public.recurring_templates;
CREATE POLICY "recurring_update_own" ON public.recurring_templates
  FOR UPDATE USING (user_id = auth.uid());

-- Users can delete their own recurring templates
DROP POLICY IF EXISTS "recurring_delete_own" ON public.recurring_templates;
CREATE POLICY "recurring_delete_own" ON public.recurring_templates
  FOR DELETE USING (user_id = auth.uid());
