-- Create increment_scans RPC function
-- This function safely increments the scans_this_month counter for a user

CREATE OR REPLACE FUNCTION increment_scans(user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE auth.users
  SET scans_this_month = scans_this_month + 1
  WHERE id = user_id;
END;
$$;

-- Create get_user_scan_status RPC function
-- This function retrieves the user's subscription status and scan count

CREATE OR REPLACE FUNCTION get_user_scan_status(user_id UUID)
RETURNS TABLE (
  is_pro BOOLEAN,
  scans_this_month INT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT u.is_pro, u.scans_this_month
  FROM auth.users u
  WHERE u.id = user_id;
END;
$$;
