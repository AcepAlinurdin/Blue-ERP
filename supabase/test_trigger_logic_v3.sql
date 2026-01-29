-- ==============================================================================
-- LIVE TEST V3: TRIGGER VALIDATION (RESULT TABLE)
-- ==============================================================================
-- This script performs the same test but returns a TABLE result.
-- You will see the result directly in the 'Results' tab.
-- ==============================================================================

BEGIN;

-- Create a temporary table to store results
CREATE TEMP TABLE test_results (
    step TEXT,
    workshop_id UUID,
    balance NUMERIC,
    message TEXT
) ON COMMIT DROP;

DO $$
DECLARE
    v_workshop_id UUID;
    v_owner_id UUID;
    v_start_balance NUMERIC;
    v_end_balance NUMERIC;
    v_test_amount NUMERIC := 1000.00;
BEGIN
    -- 1. Find Target
    SELECT u.workshop_id, u.id, w.balance 
    INTO v_workshop_id, v_owner_id, v_start_balance
    FROM public.users u
    JOIN public.workshops w ON u.workshop_id = w.id
    LIMIT 1;

    INSERT INTO test_results VALUES ('1. Initial State', v_workshop_id, v_start_balance, 'Starting Balance');

    -- 2. Simulate Payment
    INSERT INTO public.topup_transactions (
        id, amount, status, workshop_id, owner_id, payment_method
    ) VALUES (
        gen_random_uuid(), v_test_amount, 'paid', v_workshop_id, v_owner_id, 'manual_test_v3'
    );

    -- 3. Check Result
    SELECT balance INTO v_end_balance FROM public.workshops WHERE id = v_workshop_id;
    
    INSERT INTO test_results VALUES ('2. Final State', v_workshop_id, v_end_balance, 'Balance After TopUp (+1000)');

    -- 4. Verify
    IF v_end_balance = (COALESCE(v_start_balance, 0) + v_test_amount) THEN
        INSERT INTO test_results VALUES ('3. Conclusion', v_workshop_id, NULL, '✅ SUCCESS: Balence Increased!');
    ELSE
        INSERT INTO test_results VALUES ('3. Conclusion', v_workshop_id, NULL, '❌ FAILURE: Balance Did Not Change');
    END IF;

END $$;

-- SHOW THE RESULTS
SELECT * FROM test_results;

ROLLBACK; -- Undo changes
