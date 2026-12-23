ALTER POLICY "Profiles are viewable by everyone"
  ON public.profiles
  TO authenticated
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Profiles are viewable by everyone"
  ON public.profiles
  RENAME TO "Users can view their own profile";

ALTER POLICY "Profiles viewable by authenticated"
  ON public.svc_profiles
  TO authenticated
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Profiles viewable by authenticated"
  ON public.svc_profiles
  RENAME TO "Users can view their own service profile";

ALTER POLICY "Events are viewable by everyone"
  ON public.events
  TO authenticated
  USING ((select auth.uid()) = created_by);

ALTER POLICY "Events are viewable by everyone"
  ON public.events
  RENAME TO "Users can view their own events";