-- A coach marks an athlete Withdrawn (coach specification §12).
--
-- On its own because a new enum value cannot be used in the transaction
-- that adds it; 20261209120100_session_withdrawn_rules uses it.
alter type public.session_status add value if not exists 'withdrawn';
