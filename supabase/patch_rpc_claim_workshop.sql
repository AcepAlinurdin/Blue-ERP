-- Secure Function to Claim a Workshop
-- This bypasses RLS rules by running as SECURITY DEFINER
-- But it strictly enforces logic: Can ONLY claim if owner_id is currently NULL.

CREATE OR REPLACE FUNCTION claim_workshop(target_workshop_id UUID, new_owner_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER -- Runs with privileges of creator (admin), bypassing RLS
AS $$
DECLARE
    affected_rows INTEGER;
BEGIN
    -- Check if workshop exists and has NO owner
    UPDATE workshops
    SET owner_id = new_owner_id
    WHERE id = target_workshop_id 
    AND owner_id IS NULL; -- Critical Safety Check

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    IF affected_rows > 0 THEN
        RETURN TRUE;
    ELSE
        -- Return false if workshop not found OR already has an owner
        RETURN FALSE;
    END IF;
END;
$$;
