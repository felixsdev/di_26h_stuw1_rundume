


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


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';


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
    "description" "text" NOT NULL
);


ALTER TABLE "public"."activities" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_activity"("p_user_id" "uuid", "p_slug" "text", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_category_ids" "uuid"[] DEFAULT '{}'::"uuid"[]) RETURNS "public"."activities"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$declare
  v public.activities;
begin
  if coalesce(cardinality(p_category_ids), 0) < 1 then
    raise exception 'An activity needs at least one category'
      using errcode = 'check_violation';
  end if;

  insert into public.activities
    (user_id, slug, name, description, mood_energy, mood_social, mood_adventure)
  values
    (p_user_id, p_slug, p_name, p_description, p_mood_energy, p_mood_social, p_mood_adventure)
  returning * into v;

  insert into public.activities_has_categories (activity_id, category_id)
  select v.id, unnest(p_category_ids);

  return v;
end;$$;


ALTER FUNCTION "public"."create_activity"("p_user_id" "uuid", "p_slug" "text", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_category_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$begin
  if nullif(trim(new.raw_user_meta_data ->> 'username'), '') is null then
    insert into public.profiles (id) values (new.id);
  else
    insert into public.profiles (id, username)
    values (new.id, trim(new.raw_user_meta_data ->> 'username'));
  end if;
  return new;
end;$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_activity"("p_id" "uuid", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_category_ids" "uuid"[] DEFAULT '{}'::"uuid"[]) RETURNS "public"."activities"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$declare
  v public.activities;
begin
  if coalesce(cardinality(p_category_ids), 0) < 1 then
    raise exception 'An activity needs at least one category'
      using errcode = 'check_violation';
  end if;

  update public.activities
  set name = p_name,
      description = p_description,
      mood_energy = p_mood_energy,
      mood_social = p_mood_social,
      mood_adventure = p_mood_adventure
  where id = p_id
  returning * into v;

  delete from public.activities_has_categories where activity_id = p_id;

  insert into public.activities_has_categories (activity_id, category_id)
  select p_id, unnest(p_category_ids);

  return v;
end;$$;


ALTER FUNCTION "public"."update_activity"("p_id" "uuid", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_category_ids" "uuid"[]) OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."activities_has_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "activity_id" "uuid" NOT NULL,
    "category_id" "uuid" NOT NULL
);


ALTER TABLE "public"."activities_has_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "icon" "text" NOT NULL
);


ALTER TABLE "public"."categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "username" "text" DEFAULT ('user_'::"text" || "substr"(("gen_random_uuid"())::"text", 1, 8)) NOT NULL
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



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



CREATE INDEX "activities_has_activity_categories_category_id_idx" ON "public"."activities_has_categories" USING "btree" ("category_id");



CREATE INDEX "activities_user_id_created_at_idx" ON "public"."activities" USING "btree" ("user_id", "created_at" DESC);



CREATE UNIQUE INDEX "profiles_username_lower_key" ON "public"."profiles" USING "btree" ("lower"("username"));



ALTER TABLE ONLY "public"."activities_has_categories"
    ADD CONSTRAINT "activities_has_activity_categories_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."activities_has_categories"
    ADD CONSTRAINT "activities_has_activity_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE "public"."activities" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."activities_has_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT ALL ON TABLE "public"."activities" TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_activity"("p_user_id" "uuid", "p_slug" "text", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_category_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_activity"("p_user_id" "uuid", "p_slug" "text", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_category_ids" "uuid"[]) TO "service_role";



REVOKE ALL ON FUNCTION "public"."update_activity"("p_id" "uuid", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_category_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_activity"("p_id" "uuid", "p_name" "text", "p_description" "text", "p_mood_energy" integer, "p_mood_social" integer, "p_mood_adventure" integer, "p_category_ids" "uuid"[]) TO "service_role";



GRANT ALL ON TABLE "public"."activities_has_categories" TO "service_role";



GRANT ALL ON TABLE "public"."categories" TO "service_role";



GRANT REFERENCES,MAINTAIN ON TABLE "public"."profiles" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."profiles" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";







