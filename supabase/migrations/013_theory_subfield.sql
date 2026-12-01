-- 013: a subfield for Theory papers (James, Nov 30, 2026).
-- Run once in Supabase -> SQL Editor.
--
-- The Theory organizers asked for a drop-down on the Theory Submit page: Mechanism Design
-- and Auctions, Game Theory, Matching, ... Other. The list itself lives in the page
-- (THEORY_SUBFIELDS in assets/config.js), so it can change without a database change; the
-- database only keeps Trade papers free of a subfield and the value short.

alter table public.submissions add column subfield text;

alter table public.submissions add constraint submissions_subfield_theory_only
  check (subfield is null or (program = 'Theory' and char_length(subfield) between 1 and 80));

-- Authors choose it when they submit and can change it until the deadline, like the title.
grant insert (subfield), update (subfield) on public.submissions to authenticated;
