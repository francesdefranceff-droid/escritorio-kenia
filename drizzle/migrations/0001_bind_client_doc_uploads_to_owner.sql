ALTER POLICY "auth upload client-docs"
ON storage.objects
WITH CHECK (
  bucket_id = 'client-docs'
  AND owner_id = (select auth.uid()::text)
);