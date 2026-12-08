-- ============================================================================
-- Phase 6: Public, privacy-safe landing network map nodes
-- ============================================================================
-- Exposes ONLY anonymized node kind ('hospital' | 'donor'), coordinates rounded
-- to 2 decimal places (~1 km precision), blood_group for donors, and
-- availability flag. Zero IDs, names, phones, or exact addresses.
-- ============================================================================

CREATE OR REPLACE VIEW public.public_landing_nodes AS
WITH hospital_nodes AS (
  SELECT DISTINCT
    'hospital'::text AS kind,
    round(src.lat::numeric, 2)::double precision AS lat,
    round(src.lng::numeric, 2)::double precision AS lng,
    NULL::text AS blood_group,
    true AS is_available
  FROM (
    SELECT br.lat, br.lng
    FROM public.blood_requests br
    WHERE br.lat IS NOT NULL AND br.lng IS NOT NULL
    UNION ALL
    SELECT p.lat, p.lng
    FROM public.profiles p
    WHERE p.role = 'coordinator'
      AND p.account_status = 'active'
      AND p.lat IS NOT NULL
      AND p.lng IS NOT NULL
  ) src
  LIMIT 15
),
donor_nodes AS (
  SELECT
    'donor'::text AS kind,
    round(d.lat::numeric, 2)::double precision AS lat,
    round(d.lng::numeric, 2)::double precision AS lng,
    d.blood_group::text AS blood_group,
    (d.is_available AND public.is_donor_eligible(d.last_donation_date)) AS is_available
  FROM public.profiles d
  WHERE d.role = 'donor'
    AND d.account_status = 'active'
    AND d.lat IS NOT NULL
    AND d.lng IS NOT NULL
  ORDER BY d.updated_at DESC
  LIMIT 45
)
SELECT kind, lat, lng, blood_group, is_available FROM hospital_nodes
UNION ALL
SELECT kind, lat, lng, blood_group, is_available FROM donor_nodes
LIMIT 60;

REVOKE ALL ON public.public_landing_nodes FROM PUBLIC;
GRANT SELECT ON public.public_landing_nodes TO anon, authenticated;
