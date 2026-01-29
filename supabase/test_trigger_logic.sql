-- ==============================================================================
-- LIVE TEST: TRIGGER VALIDATION
-- ==============================================================================
-- This script will simulate a real TopUp to see if the balance increases.
-- ==============================================================================

BEGIN;

DO $$
DECLARE
    v_workshop_id UUID;
    v_start_balance NUMERIC;
    v_end_balance NUMERIC;
    v_test_amount NUMERIC := 1000.00; -- Small amount for testing
BEGIN
    -- 1. Pick a target workshop (The first one found)
    SELECT id, balance INTO v_workshop_id, v_start_balance 
    FROM public.workshops 
    LIMIT 1;

    RAISE NOTICE 'Test Workshop ID: %', v_workshop_id;
    RAISE NOTICE 'Starting Balance: %', COALESCE(v_start_balance, 0);

    -- 2. Simulate a PAID TopUp
    INSERT INTO public.topup_transactions (
        id,
        amount,
        status,
        workshop_id,
        owner_id,
        payment_method
    ) VALUES (
        gen_random_uuid(),
        v_test_amount,
        'paid', -- Directly inserting as PAID to fire trigger
        v_workshop_id,
        (SELECT owner_id FROM public.workshops WHERE id = v_workshop_id),
        'manual_test'
    );

    -- 3. Check New Balance
    SELECT balance INTO v_end_balance 
    FROM public.workshops 
    WHERE id = v_workshop_id;

    RAISE NOTICE 'Ending Balance: %', v_end_balance;

    -- 4. Conclusion
    IF v_end_balance = (COALESCE(v_start_balance, 0) + v_test_amount) THEN
        RAISE NOTICE '✅ SUCCESS: Trigger is WORKING! Balance increased by 1000.';
    ELSE
        RAISE NOTICE '❌ FAILURE: Balance did NOT change. Trigger is broken or missing.';
    END IF;

END $$;

ROLLBACK; -- We rollback changes so we don't actually mess up your real money/data
