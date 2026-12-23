-- Storage only deletes objects the caller can also select, so managers need to
-- see their own restaurant's folder for "remove" to work. Guests still load
-- photos through the public URL, which needs no policy.
create policy "menu photos: managers read" on storage.objects for select to authenticated
  using (bucket_id = 'menu-photos' and public.is_manager((storage.foldername(name))[1]));
