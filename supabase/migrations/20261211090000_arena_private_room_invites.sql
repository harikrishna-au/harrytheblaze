-- Private-room invite codes are stored on Arena rooms. The standalone Arena
-- migration was not part of the Supabase migration stream used in production.
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS invite_code varchar(8);
CREATE UNIQUE INDEX IF NOT EXISTS rooms_invite_code_idx
  ON public.rooms (invite_code) WHERE invite_code IS NOT NULL;
NOTIFY pgrst, 'reload schema';
