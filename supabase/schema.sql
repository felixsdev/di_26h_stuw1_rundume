


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "private";


ALTER SCHEMA "private" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "private"."is_chat_member"("p_topic" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select p_topic = 'direct:' || (select auth.uid())::text
    or exists (
      select 1 from public.activity_participants p
      where p.user_id = (select auth.uid())
        and p.status = 'accepted'
        and 'chat:' || p.activity_id::text = p_topic
    )
    or exists (
      select 1 from public.group_members m
      where m.user_id = (select auth.uid())
        and 'group:' || m.group_id::text = p_topic
    );
$$;


ALTER FUNCTION "private"."is_chat_member"("p_topic" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."accept_request"("p_participant_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$declare
  v_activity_id uuid;
  v_max smallint;
begin
  select activity_id into v_activity_id
  from public.activity_participants
  where id = p_participant_id and status = 'pending';
  if not found then
    raise exception 'Request is not open' using errcode = 'MA005';
  end if;

  select max_participants into v_max
  from public.activities where id = v_activity_id for update;

  if v_max is not null and (
    select count(*) from public.activity_participants
    where activity_id = v_activity_id and status = 'accepted'
  ) >= v_max then
    raise exception 'This activity is full' using errcode = 'MA001';
  end if;

  update public.activity_participants
  set status = 'accepted', answered_at = now()
  where id = p_participant_id and status = 'pending';
end;$$;


ALTER FUNCTION "public"."accept_request"("p_participant_id" "uuid") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."activities" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "mood_energy" smallint NOT NULL,
    "mood_social" smallint NOT NULL,
    "mood_adventure" smallint NOT NULL,
    "description" "text" NOT NULL,
    "max_participants" smallint,
    "requires_approval" boolean DEFAULT false NOT NULL,
    "starts_at" timestamp with time zone NOT NULL,
    "ends_at" timestamp with time zone,
    "lat" double precision,
    "lng" double precision,
    "photo_path" "text",
    "icon" "text",
    "group_id" "uuid",
    "members_only" boolean DEFAULT false NOT NULL,
    "thumb_path" "text",
    CONSTRAINT "activities_ends_after_start" CHECK ((("ends_at" IS NULL) OR ("ends_at" > "starts_at"))),
    CONSTRAINT "activities_location_check" CHECK (((("lat" IS NULL) AND ("lng" IS NULL)) OR ((("lat" >= ('-90'::integer)::double precision) AND ("lat" <= (90)::double precision)) AND (("lng" >= ('-180'::integer)::double precision) AND ("lng" <= (180)::double precision)) AND ("lat" IS NOT NULL) AND ("lng" IS NOT NULL)))),
    CONSTRAINT "activities_max_participants_check" CHECK ((("max_participants" >= 2) AND ("max_participants" <= 999))),
    CONSTRAINT "activities_mood_adventure_check" CHECK ((("mood_adventure" >= 1) AND ("mood_adventure" <= 3))),
    CONSTRAINT "activities_mood_energy_check" CHECK ((("mood_energy" >= 1) AND ("mood_energy" <= 3))),
    CONSTRAINT "activities_mood_social_check" CHECK ((("mood_social" >= 1) AND ("mood_social" <= 3)))
);


ALTER TABLE "public"."activities" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_activity"("p_user_id" "uuid", "p_slug" "text", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_requires_approval" boolean, "p_starts_at" timestamp with time zone, "p_max_participants" integer DEFAULT NULL::integer, "p_ends_at" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_category_ids" "uuid"[] DEFAULT '{}'::"uuid"[], "p_lat" double precision DEFAULT NULL::double precision, "p_lng" double precision DEFAULT NULL::double precision, "p_group_id" "uuid" DEFAULT NULL::"uuid", "p_members_only" boolean DEFAULT false) RETURNS "public"."activities"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  v public.activities;
begin
  if coalesce(cardinality(p_category_ids), 0) < 1 then
    raise exception 'An activity needs at least one category'
      using errcode = 'check_violation';
  end if;

  if p_starts_at <= now() then
    raise exception 'Start must be in the future'
      using errcode = 'MA007';
  end if;

  insert into public.activities
    (user_id, slug, name, description, mood_energy, mood_social, mood_adventure,
     max_participants, requires_approval, starts_at, ends_at, lat, lng,
     group_id, members_only)
  values
    (p_user_id, p_slug, p_name, p_description, p_mood_energy, p_mood_social, p_mood_adventure,
     p_max_participants, p_requires_approval, p_starts_at, p_ends_at, p_lat, p_lng,
     p_group_id, p_group_id is not null and p_members_only)
  returning * into v;

  insert into public.activities_has_categories (activity_id, category_id)
  select v.id, unnest(p_category_ids);

  -- The creator takes the first spot
  insert into public.activity_participants (activity_id, user_id, status)
  values (v.id, p_user_id, 'accepted');

  return v;
end;
$$;


ALTER FUNCTION "public"."create_activity"("p_user_id" "uuid", "p_slug" "text", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_requires_approval" boolean, "p_starts_at" timestamp with time zone, "p_max_participants" integer, "p_ends_at" timestamp with time zone, "p_category_ids" "uuid"[], "p_lat" double precision, "p_lng" double precision, "p_group_id" "uuid", "p_members_only" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."join_activity"("p_activity_id" "uuid", "p_user_id" "uuid", "p_message" "text" DEFAULT NULL::"text") RETURNS "text"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  v public.activities;
  v_status text;
begin
  select * into v from public.activities where id = p_activity_id for update;
  if not found then
    raise exception 'Activity not found' using errcode = 'P0002';
  end if;

  if v.user_id = p_user_id then
    raise exception 'You can''t join your own activity' using errcode = 'MA002';
  end if;

  if exists (
    select 1 from public.activity_participants
    where activity_id = p_activity_id and user_id = p_user_id
  ) then
    raise exception 'Already joined or requested' using errcode = 'MA003';
  end if;

  if v.max_participants is not null and (
    select count(*) from public.activity_participants
    where activity_id = p_activity_id and status = 'accepted'
  ) >= v.max_participants then
    raise exception 'This activity is full' using errcode = 'MA001';
  end if;

  v_status := case when v.requires_approval then 'pending' else 'accepted' end;

  -- A message only goes with a request, joining right away has nobody to read it
  insert into public.activity_participants (activity_id, user_id, status, request_message)
  values (
    p_activity_id, p_user_id, v_status,
    case when v_status = 'pending' then nullif(p_message, '') end
  );

  return v_status;
end;
$$;


ALTER FUNCTION "public"."join_activity"("p_activity_id" "uuid", "p_user_id" "uuid", "p_message" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."notification_count"("p_user_id" "uuid", "p_since" timestamp with time zone, "p_limit" integer) RETURNS integer
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  with seen as (
    select notifications_seen_at as at from public.profiles where id = p_user_id
  ),
  items as (
    (select 'friend_request:' || f.id as key, f.created_at as at
       from public.friendships f
      where f.addressee_id = p_user_id and f.status = 'pending'
      order by f.created_at desc limit p_limit)
    union all
    (select 'join_request:' || p.id, p.created_at
       from public.activity_participants p
       join public.activities a on a.id = p.activity_id
      where p.status = 'pending' and a.user_id = p_user_id and a.starts_at > now()
      order by p.created_at desc limit p_limit)
    union all
    (select 'friend_accepted:' || f.id, f.answered_at
       from public.friendships f
      where f.requester_id = p_user_id and f.status = 'accepted'
        and f.answered_at >= p_since
      order by f.answered_at desc limit p_limit)
    union all
    (select case p.status when 'declined' then 'join_declined:' else 'join_accepted:' end || p.id,
            p.answered_at
       from public.activity_participants p
      where p.user_id = p_user_id and p.status in ('accepted', 'declined')
        and p.answered_at >= p_since
      order by p.answered_at desc limit p_limit)
    union all
    (select 'group_invite:' || i.id, i.created_at
       from public.group_invites i
      where i.invitee_id = p_user_id and i.status = 'pending'
      order by i.created_at desc limit p_limit)
    union all
    (select 'group_invite_accepted:' || i.id, i.answered_at
       from public.group_invites i
      where i.inviter_id = p_user_id and i.status = 'accepted'
        and i.answered_at >= p_since
      order by i.answered_at desc limit p_limit)
  )
  select count(*)::integer
    from items, seen
   where items.at > seen.at
     and not exists (
       select 1 from public.notification_dismissals d
        where d.user_id = p_user_id and d.key = items.key
     );
$$;


ALTER FUNCTION "public"."notification_count"("p_user_id" "uuid", "p_since" timestamp with time zone, "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_join_after_start"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if new.status in ('accepted', 'pending')
     and (tg_op = 'INSERT' or old.status is distinct from new.status)
     and exists (
       select 1 from public.activities a
       where a.id = new.activity_id and a.starts_at <= now()
     )
  then
    raise exception 'This activity has already started'
      using errcode = 'MA006';
  end if;
  return new;
end;
$$;


ALTER FUNCTION "public"."prevent_join_after_start"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_group_categories"("p_group_id" "uuid", "p_category_ids" "uuid"[]) RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  delete from public.groups_has_categories where group_id = p_group_id;
  insert into public.groups_has_categories (group_id, category_id)
  select p_group_id, unnest(p_category_ids);
end;
$$;


ALTER FUNCTION "public"."set_group_categories"("p_group_id" "uuid", "p_category_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_activity"("p_id" "uuid", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_requires_approval" boolean, "p_starts_at" timestamp with time zone, "p_max_participants" integer DEFAULT NULL::integer, "p_ends_at" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_category_ids" "uuid"[] DEFAULT '{}'::"uuid"[], "p_lat" double precision DEFAULT NULL::double precision, "p_lng" double precision DEFAULT NULL::double precision, "p_group_id" "uuid" DEFAULT NULL::"uuid", "p_members_only" boolean DEFAULT false) RETURNS "public"."activities"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  v public.activities;
  v_current_start timestamptz;
  v_was_members_only boolean;
  v_old_group uuid;
begin
  if coalesce(cardinality(p_category_ids), 0) < 1 then
    raise exception 'An activity needs at least one category'
      using errcode = 'check_violation';
  end if;

  -- Lock the row, so joins and this check don't overlap
  select starts_at, members_only, group_id
  into v_current_start, v_was_members_only, v_old_group
  from public.activities where id = p_id for update;

  -- A started activity can't be changed anymore
  if v_current_start <= now() then
    raise exception 'This activity has already started'
      using errcode = 'MA006';
  end if;

  if p_starts_at <= now() then
    raise exception 'Start must be in the future'
      using errcode = 'MA007';
  end if;

  -- Location: null = none (also clears an earlier one).
  -- members_only only counts with a group
  update public.activities
  set name = p_name,
      description = p_description,
      mood_energy = p_mood_energy,
      mood_social = p_mood_social,
      mood_adventure = p_mood_adventure,
      max_participants = p_max_participants,
      requires_approval = p_requires_approval,
      starts_at = p_starts_at,
      ends_at = p_ends_at,
      lat = p_lat,
      lng = p_lng,
      group_id = p_group_id,
      members_only = p_group_id is not null and p_members_only
  where id = p_id
  returning * into v;

  -- Just made members-only (or moved to another group while members-only):
  -- who isn't in the group leaves (joined or asked; declined rows stay)
  if v.members_only
     and (not v_was_members_only or v_old_group is distinct from v.group_id) then
    delete from public.activity_participants p
    where p.activity_id = p_id
      and p.user_id <> v.user_id
      and p.status in ('accepted', 'pending')
      and not exists (
        select 1 from public.group_members m
        where m.group_id = v.group_id and m.user_id = p.user_id
      );
  end if;

  -- After the removals, so they make room
  if p_max_participants is not null and (
    select count(*) from public.activity_participants
    where activity_id = p_id and status = 'accepted'
  ) > p_max_participants then
    raise exception 'Limit is below the number of people who joined'
      using errcode = 'MA004';
  end if;

  delete from public.activities_has_categories where activity_id = p_id;

  insert into public.activities_has_categories (activity_id, category_id)
  select p_id, unnest(p_category_ids);

  return v;
end;
$$;


ALTER FUNCTION "public"."update_activity"("p_id" "uuid", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_requires_approval" boolean, "p_starts_at" timestamp with time zone, "p_max_participants" integer, "p_ends_at" timestamp with time zone, "p_category_ids" "uuid"[], "p_lat" double precision, "p_lng" double precision, "p_group_id" "uuid", "p_members_only" boolean) OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."activities_has_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "activity_id" "uuid" NOT NULL,
    "category_id" "uuid" NOT NULL
);


ALTER TABLE "public"."activities_has_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."activity_participants" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "activity_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "status" "text" NOT NULL,
    "request_message" "text",
    "decline_message" "text",
    "answered_at" timestamp with time zone,
    CONSTRAINT "activity_participants_decline_message_length" CHECK (("char_length"("decline_message") <= 500)),
    CONSTRAINT "activity_participants_request_message_length" CHECK (("char_length"("request_message") <= 500)),
    CONSTRAINT "activity_participants_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'accepted'::"text", 'declined'::"text"])))
);


ALTER TABLE "public"."activity_participants" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."blocks" (
    "blocker_id" "uuid" NOT NULL,
    "blocked_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "blocks_check" CHECK (("blocker_id" <> "blocked_id"))
);


ALTER TABLE "public"."blocks" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "icon" "text" NOT NULL
);


ALTER TABLE "public"."categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."chat_messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "activity_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "body" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "chat_messages_body_check" CHECK ((("char_length"("body") >= 1) AND ("char_length"("body") <= 1000)))
);


ALTER TABLE "public"."chat_messages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."direct_chats" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_a" "uuid" NOT NULL,
    "user_b" "uuid" NOT NULL,
    CONSTRAINT "direct_chats_order_check" CHECK (("user_a" < "user_b"))
);


ALTER TABLE "public"."direct_chats" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."direct_messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "chat_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "body" "text" NOT NULL,
    CONSTRAINT "direct_messages_body_check" CHECK ((("char_length"("body") >= 1) AND ("char_length"("body") <= 1000)))
);


ALTER TABLE "public"."direct_messages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."friendships" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "requester_id" "uuid" NOT NULL,
    "addressee_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "answered_at" timestamp with time zone,
    CONSTRAINT "friendships_check" CHECK (("requester_id" <> "addressee_id")),
    CONSTRAINT "friendships_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'accepted'::"text", 'declined'::"text"])))
);


ALTER TABLE "public"."friendships" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."group_invites" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "group_id" "uuid" NOT NULL,
    "inviter_id" "uuid" NOT NULL,
    "invitee_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "answered_at" timestamp with time zone,
    CONSTRAINT "group_invites_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'accepted'::"text", 'declined'::"text"])))
);


ALTER TABLE "public"."group_invites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."group_members" (
    "group_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."group_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."group_messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "group_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "body" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."group_messages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."groups" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text" DEFAULT ''::"text" NOT NULL,
    "photo_path" "text",
    "is_public" boolean DEFAULT false NOT NULL,
    "invite_code" "text" DEFAULT "encode"("extensions"."gen_random_bytes"(12), 'hex'::"text") NOT NULL,
    "owner_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "icon" "text",
    "thumb_path" "text"
);


ALTER TABLE "public"."groups" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."groups_has_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "group_id" "uuid" NOT NULL,
    "category_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."groups_has_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notification_dismissals" (
    "user_id" "uuid" NOT NULL,
    "key" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."notification_dismissals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "username" "text" DEFAULT ('user_'::"text" || "substr"(("gen_random_uuid"())::"text", 1, 8)) NOT NULL,
    "likes" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "bio" "text",
    "birth_date" "date",
    "location" "text",
    "instagram_url" "text",
    "facebook_url" "text",
    "like_icons" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "photo_path" "text",
    "notifications_seen_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "language" "text",
    "thumb_path" "text",
    CONSTRAINT "profiles_bio_length" CHECK ((("char_length"("bio") >= 1) AND ("char_length"("bio") <= 140))),
    CONSTRAINT "profiles_birth_date_range" CHECK (("birth_date" >= '1900-01-01'::"date")),
    CONSTRAINT "profiles_facebook_url_format" CHECK ((("facebook_url" ~ '^https://(www\.|m\.)?facebook\.com/'::"text") AND ("char_length"("facebook_url") <= 200))),
    CONSTRAINT "profiles_instagram_url_format" CHECK ((("instagram_url" ~ '^https://(www\.)?instagram\.com/'::"text") AND ("char_length"("instagram_url") <= 200))),
    CONSTRAINT "profiles_language_check" CHECK (("language" = ANY (ARRAY['de'::"text", 'en'::"text"]))),
    CONSTRAINT "profiles_like_icons_count" CHECK ((("cardinality"("like_icons") = 0) OR ("cardinality"("like_icons") = "cardinality"("likes")))),
    CONSTRAINT "profiles_likes_count" CHECK (("cardinality"("likes") = ANY (ARRAY[0, 3]))),
    CONSTRAINT "profiles_location_length" CHECK ((("char_length"("location") >= 2) AND ("char_length"("location") <= 60)))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


ALTER TABLE ONLY "public"."activities_has_categories"
    ADD CONSTRAINT "activities_has_activity_categories_activity_id_category_id_key" UNIQUE ("activity_id", "category_id");



ALTER TABLE ONLY "public"."activities_has_categories"
    ADD CONSTRAINT "activities_has_activity_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."categories"
    ADD CONSTRAINT "activity_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."categories"
    ADD CONSTRAINT "activity_categories_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."activity_participants"
    ADD CONSTRAINT "activity_participants_activity_id_user_id_key" UNIQUE ("activity_id", "user_id");



ALTER TABLE ONLY "public"."activity_participants"
    ADD CONSTRAINT "activity_participants_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."blocks"
    ADD CONSTRAINT "blocks_pkey" PRIMARY KEY ("blocker_id", "blocked_id");



ALTER TABLE ONLY "public"."chat_messages"
    ADD CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."direct_chats"
    ADD CONSTRAINT "direct_chats_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."direct_chats"
    ADD CONSTRAINT "direct_chats_users_key" UNIQUE ("user_a", "user_b");



ALTER TABLE ONLY "public"."direct_messages"
    ADD CONSTRAINT "direct_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."friendships"
    ADD CONSTRAINT "friendships_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."group_invites"
    ADD CONSTRAINT "group_invites_group_id_invitee_id_key" UNIQUE ("group_id", "invitee_id");



ALTER TABLE ONLY "public"."group_invites"
    ADD CONSTRAINT "group_invites_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."group_members"
    ADD CONSTRAINT "group_members_pkey" PRIMARY KEY ("group_id", "user_id");



ALTER TABLE ONLY "public"."group_messages"
    ADD CONSTRAINT "group_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."groups_has_categories"
    ADD CONSTRAINT "groups_has_categories_group_id_category_id_key" UNIQUE ("group_id", "category_id");



ALTER TABLE ONLY "public"."groups_has_categories"
    ADD CONSTRAINT "groups_has_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."groups"
    ADD CONSTRAINT "groups_invite_code_key" UNIQUE ("invite_code");



ALTER TABLE ONLY "public"."groups"
    ADD CONSTRAINT "groups_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."groups"
    ADD CONSTRAINT "groups_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."notification_dismissals"
    ADD CONSTRAINT "notification_dismissals_pkey" PRIMARY KEY ("user_id", "key");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



CREATE INDEX "activities_group_idx" ON "public"."activities" USING "btree" ("group_id");



CREATE INDEX "activities_has_activity_categories_category_id_idx" ON "public"."activities_has_categories" USING "btree" ("category_id");



CREATE INDEX "activities_starts_at_idx" ON "public"."activities" USING "btree" ("starts_at");



CREATE INDEX "activities_user_id_created_at_idx" ON "public"."activities" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "activity_participants_activity_id_status_idx" ON "public"."activity_participants" USING "btree" ("activity_id", "status");



CREATE INDEX "activity_participants_user_id_idx" ON "public"."activity_participants" USING "btree" ("user_id");



CREATE INDEX "blocks_blocked_id_idx" ON "public"."blocks" USING "btree" ("blocked_id");



CREATE INDEX "chat_messages_activity_created_idx" ON "public"."chat_messages" USING "btree" ("activity_id", "created_at");



CREATE INDEX "chat_messages_user_id_idx" ON "public"."chat_messages" USING "btree" ("user_id");



CREATE INDEX "direct_chats_user_b_idx" ON "public"."direct_chats" USING "btree" ("user_b");



CREATE INDEX "direct_messages_chat_created_idx" ON "public"."direct_messages" USING "btree" ("chat_id", "created_at");



CREATE INDEX "direct_messages_user_id_idx" ON "public"."direct_messages" USING "btree" ("user_id");



CREATE INDEX "friendships_addressee_idx" ON "public"."friendships" USING "btree" ("addressee_id", "status");



CREATE UNIQUE INDEX "friendships_pair_key" ON "public"."friendships" USING "btree" (LEAST("requester_id", "addressee_id"), GREATEST("requester_id", "addressee_id"));



CREATE INDEX "friendships_requester_idx" ON "public"."friendships" USING "btree" ("requester_id", "status");



CREATE INDEX "group_invites_invitee_id_idx" ON "public"."group_invites" USING "btree" ("invitee_id", "status");



CREATE INDEX "group_invites_inviter_id_idx" ON "public"."group_invites" USING "btree" ("inviter_id", "status");



CREATE INDEX "group_members_user_idx" ON "public"."group_members" USING "btree" ("user_id");



CREATE INDEX "group_messages_group_created_idx" ON "public"."group_messages" USING "btree" ("group_id", "created_at" DESC);



CREATE INDEX "group_messages_user_id_idx" ON "public"."group_messages" USING "btree" ("user_id");



CREATE INDEX "groups_has_categories_category_idx" ON "public"."groups_has_categories" USING "btree" ("category_id");



CREATE INDEX "groups_owner_id_idx" ON "public"."groups" USING "btree" ("owner_id");



CREATE INDEX "profiles_username_idx" ON "public"."profiles" USING "btree" ("username");



CREATE UNIQUE INDEX "profiles_username_lower_key" ON "public"."profiles" USING "btree" ("lower"("username"));



CREATE INDEX "profiles_username_trgm_idx" ON "public"."profiles" USING "gin" ("username" "extensions"."gin_trgm_ops");



CREATE OR REPLACE TRIGGER "activity_participants_prevent_join_after_start" BEFORE INSERT OR UPDATE OF "status" ON "public"."activity_participants" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_join_after_start"();



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."activities_has_categories"
    ADD CONSTRAINT "activities_has_activity_categories_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."activities_has_categories"
    ADD CONSTRAINT "activities_has_activity_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."activity_participants"
    ADD CONSTRAINT "activity_participants_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."activity_participants"
    ADD CONSTRAINT "activity_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."blocks"
    ADD CONSTRAINT "blocks_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."blocks"
    ADD CONSTRAINT "blocks_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."chat_messages"
    ADD CONSTRAINT "chat_messages_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."chat_messages"
    ADD CONSTRAINT "chat_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."direct_chats"
    ADD CONSTRAINT "direct_chats_user_a_fkey" FOREIGN KEY ("user_a") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."direct_chats"
    ADD CONSTRAINT "direct_chats_user_b_fkey" FOREIGN KEY ("user_b") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."direct_messages"
    ADD CONSTRAINT "direct_messages_chat_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "public"."direct_chats"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."direct_messages"
    ADD CONSTRAINT "direct_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."friendships"
    ADD CONSTRAINT "friendships_addressee_id_fkey" FOREIGN KEY ("addressee_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."friendships"
    ADD CONSTRAINT "friendships_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."group_invites"
    ADD CONSTRAINT "group_invites_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."group_invites"
    ADD CONSTRAINT "group_invites_invitee_id_fkey" FOREIGN KEY ("invitee_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."group_invites"
    ADD CONSTRAINT "group_invites_inviter_id_fkey" FOREIGN KEY ("inviter_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."group_members"
    ADD CONSTRAINT "group_members_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."group_members"
    ADD CONSTRAINT "group_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."group_messages"
    ADD CONSTRAINT "group_messages_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."group_messages"
    ADD CONSTRAINT "group_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."groups_has_categories"
    ADD CONSTRAINT "groups_has_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."groups_has_categories"
    ADD CONSTRAINT "groups_has_categories_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."groups"
    ADD CONSTRAINT "groups_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notification_dismissals"
    ADD CONSTRAINT "notification_dismissals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE "public"."activities" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."activities_has_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."activity_participants" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."blocks" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."chat_messages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."direct_chats" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."direct_messages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."friendships" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."group_invites" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."group_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."group_messages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."groups" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."groups_has_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notification_dismissals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "private" TO "authenticated";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "private"."is_chat_member"("p_topic" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_chat_member"("p_topic" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."accept_request"("p_participant_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."accept_request"("p_participant_id" "uuid") TO "service_role";



GRANT ALL ON TABLE "public"."activities" TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_activity"("p_user_id" "uuid", "p_slug" "text", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_requires_approval" boolean, "p_starts_at" timestamp with time zone, "p_max_participants" integer, "p_ends_at" timestamp with time zone, "p_category_ids" "uuid"[], "p_lat" double precision, "p_lng" double precision, "p_group_id" "uuid", "p_members_only" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_activity"("p_user_id" "uuid", "p_slug" "text", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_requires_approval" boolean, "p_starts_at" timestamp with time zone, "p_max_participants" integer, "p_ends_at" timestamp with time zone, "p_category_ids" "uuid"[], "p_lat" double precision, "p_lng" double precision, "p_group_id" "uuid", "p_members_only" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."join_activity"("p_activity_id" "uuid", "p_user_id" "uuid", "p_message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."join_activity"("p_activity_id" "uuid", "p_user_id" "uuid", "p_message" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."notification_count"("p_user_id" "uuid", "p_since" timestamp with time zone, "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."notification_count"("p_user_id" "uuid", "p_since" timestamp with time zone, "p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."prevent_join_after_start"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."set_group_categories"("p_group_id" "uuid", "p_category_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_group_categories"("p_group_id" "uuid", "p_category_ids" "uuid"[]) TO "service_role";



REVOKE ALL ON FUNCTION "public"."update_activity"("p_id" "uuid", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_requires_approval" boolean, "p_starts_at" timestamp with time zone, "p_max_participants" integer, "p_ends_at" timestamp with time zone, "p_category_ids" "uuid"[], "p_lat" double precision, "p_lng" double precision, "p_group_id" "uuid", "p_members_only" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_activity"("p_id" "uuid", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_requires_approval" boolean, "p_starts_at" timestamp with time zone, "p_max_participants" integer, "p_ends_at" timestamp with time zone, "p_category_ids" "uuid"[], "p_lat" double precision, "p_lng" double precision, "p_group_id" "uuid", "p_members_only" boolean) TO "service_role";



GRANT ALL ON TABLE "public"."activities_has_categories" TO "service_role";



GRANT ALL ON TABLE "public"."activity_participants" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."blocks" TO "service_role";



GRANT ALL ON TABLE "public"."categories" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."chat_messages" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."direct_chats" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."direct_messages" TO "service_role";



GRANT ALL ON TABLE "public"."friendships" TO "service_role";



GRANT REFERENCES,MAINTAIN ON TABLE "public"."group_invites" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."group_invites" TO "authenticated";
GRANT ALL ON TABLE "public"."group_invites" TO "service_role";



GRANT REFERENCES,MAINTAIN ON TABLE "public"."group_members" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."group_members" TO "authenticated";
GRANT ALL ON TABLE "public"."group_members" TO "service_role";



GRANT REFERENCES,MAINTAIN ON TABLE "public"."group_messages" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."group_messages" TO "authenticated";
GRANT ALL ON TABLE "public"."group_messages" TO "service_role";



GRANT REFERENCES,MAINTAIN ON TABLE "public"."groups" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."groups" TO "authenticated";
GRANT ALL ON TABLE "public"."groups" TO "service_role";



GRANT REFERENCES,MAINTAIN ON TABLE "public"."groups_has_categories" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."groups_has_categories" TO "authenticated";
GRANT ALL ON TABLE "public"."groups_has_categories" TO "service_role";



GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."notification_dismissals" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."profiles" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";







