-- ==============================================================================
-- LIVE TEST V2: TRIGGER VALIDATION (CORRECTED)
-- ==============================================================================
-- Previous test failed because 'workshops' implies 'users' link to it.
-- This script correctly fetches an owner from 'users'.
-- ==============================================================================

BEGIN;

DO $$
DECLARE
    v_workshop_id UUID;
    v_owner_id UUID;
    v_start_balance NUMERIC;
    v_end_balance NUMERIC;
    v_test_amount NUMERIC := 1000.00;
BEGIN
    -- 1. Get a Workshop and a Valid Owner (User)
    SELECT u.workshop_id, u.id, w.balance 
    INTO v_workshop_id, v_owner_id, v_start_balance
    FROM public.users u
    JOIN public.workshops w ON u.workshop_id = w.id
    LIMIT 1;

    IF v_workshop_id IS NULL THEN
        RAISE EXCEPTION 'No valid user/workshop pair found for testing.';
    END IF;

    RAISE NOTICE 'Test Workshop ID: %', v_workshop_id;
    RAISE NOTICE 'Test Owner ID: %', v_owner_id;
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
        'paid', -- Directly inserting as PAID
        v_workshop_id,
        v_owner_id,
        'manual_test'
    );

    -- 3. Check New Balance
    SELECT balance INTO v_end_balance 
    FROM public.workshops 
    WHERE id = v_workshop_id;

    RAISE NOTICE 'Ending Balance: %', v_end_balance;

    -- 4. Conclusion
    IF v_end_balance = (COALESCE(v_start_balance, 0) + v_test_amount) THEN
        RAISE NOTICE '✅ SUCCESS: Trigger is WORKING! Balance increased correctly.';
    ELSE
        RAISE NOTICE '❌ FAILURE: Balance did NOT change.';
    END IF;

END $$;

ROLLBACK; -- Clean up test data
