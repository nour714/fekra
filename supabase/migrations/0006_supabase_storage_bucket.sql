-- Supabase Storage bucket for gift media (photos, voice notes, scratch images, receipts)
-- Zero-card free tier fallback/primary storage when Cloudflare R2 is not configured.
-- Public read by exact unguessable UUID path (server-proxied via /api/media/[id] for access control);
-- listing & mutations are locked down via strict RLS on storage.objects.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'gift-media',
  'gift-media',
  true,
  4194304,
  ARRAY[
    'image/webp',
    'image/jpeg',
    'image/png',
    'audio/mp4',
    'audio/x-m4a',
    'audio/webm',
    'audio/mpeg',
    'audio/aac',
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/ogg'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "gift_media_owner_select" ON storage.objects;
CREATE POLICY "gift_media_owner_select"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'gift-media'
  AND (storage.foldername(name))[1] = 'uploads'
  AND (
    (storage.foldername(name))[2] = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
    )
  )
);

DROP POLICY IF EXISTS "gift_media_owner_insert" ON storage.objects;
CREATE POLICY "gift_media_owner_insert"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'gift-media'
  AND (storage.foldername(name))[1] = 'uploads'
  AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS "gift_media_owner_update" ON storage.objects;
CREATE POLICY "gift_media_owner_update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'gift-media'
  AND (storage.foldername(name))[1] = 'uploads'
  AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
)
WITH CHECK (
  bucket_id = 'gift-media'
  AND (storage.foldername(name))[1] = 'uploads'
  AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS "gift_media_owner_delete" ON storage.objects;
CREATE POLICY "gift_media_owner_delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'gift-media'
  AND (storage.foldername(name))[1] = 'uploads'
  AND (
    (storage.foldername(name))[2] = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
    )
  )
);
