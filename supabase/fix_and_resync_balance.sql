-- ==============================================================================
-- EMERGENCY FIX: RESYNC BALANCE & FIX RLS VISIBILITY
-- ==============================================================================

BEGIN;

-- 1. FIX VISIBILITY: Ensure we can READ the workshop data
ALTER TABLE public.workshops ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view workshops" ON public.workshops;
DROP POLICY IF EXISTS "Start fresh workshop policy" ON public.workshops;

-- Strict policy: Users can only view their own workshop
CREATE POLICY "Users can view own workshop"
ON public.workshops
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT workshop_id FROM public.users WHERE id = auth.uid()
  )
);

-- 2. MASS RESYNC: Recalculate Balance from History
-- Formula: 40,000 (Bonus) + TopUps - (Transactions * 500)

DO $$ 
DECLARE 
    r RECORD;
    v_total_topup NUMERIC;
    v_total_fee NUMERIC;
    v_final_balance NUMERIC;
BEGIN
    FOR r IN SELECT id, name FROM public.workshops LOOP
        
        -- A. Calculate Total TopUp (Paid)
        SELECT COALESCE(SUM(amount), 0) INTO v_total_topup
        FROM public.topup_transactions
        WHERE workshop_id = r.id
        AND status = 'paid';
        
        -- B. Calculate Total Fees (Paid Transactions * 500)
        SELECT COALESCE(COUNT(*), 0) * 500 INTO v_total_fee
        FROM public.transactions
        WHERE workshop_id = r.id
        AND status = 'paid';
        
        -- C. Net Balance = 40000 + TopUp - Fees
        v_final_balance := 40000 + v_total_topup - v_total_fee;
        
        -- D. Update
        UPDATE public.workshops
        SET balance = v_final_balance
        WHERE id = r.id;
        
        RAISE NOTICE 'Workshop %: TopUp=% | Fees=% | Final=%', r.name, v_total_topup, v_total_fee, v_final_balance;
        
    END LOOP;
END $$;

-- 3. Reload Schema
NOTIFY pgrst, 'reload schema';

COMMIT;
