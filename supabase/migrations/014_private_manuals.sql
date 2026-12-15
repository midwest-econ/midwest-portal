-- 014: organizer manuals behind sign-in (James, Dec 9, 2026).
-- Run once in Supabase -> SQL Editor.
--
-- The reviewer manuals stay public in the portal's manuals/ folder. The organizer and meeting
-- admin manuals move to a private bucket, 'manuals', and the organizer page opens them with a
-- short-lived link, like the paper PDFs:
--   organizer_trade_portalManual.pdf   Trade organizers
--   admin_portalManual.pdf             Trade organizers (James: the admin manual is for Trade only)
--   organizer_theory_portalManual.pdf  Theory organizers
-- A role for any meeting counts, including the Demo. Files are uploaded (and replaced) by James
-- in Supabase -> Storage -> manuals; nobody can upload from the portal.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('manuals', 'manuals', false, 20971520, array['application/pdf']);

create policy "organizers read their manuals"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'manuals' and (
    (name in ('organizer_trade_portalManual.pdf', 'admin_portalManual.pdf') and public.organizes_program('Trade'))
    or (name = 'organizer_theory_portalManual.pdf' and public.organizes_program('Theory'))
  ));
