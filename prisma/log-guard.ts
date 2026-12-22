import type { PrismaClient } from "@prisma/client";

/**
 * Closes the tables to every role except the owner. Hosts such as Supabase expose the
 * public schema through an extra web API, which would bypass the rules in this app.
 */
export async function lockTables(prisma: PrismaClient) {
  await prisma.$executeRawUnsafe(`
    DO $$
    DECLARE item record;
    BEGIN
      FOR item IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', item.tablename);
      END LOOP;
      FOR item IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
        EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', item.rolname);
      END LOOP;
    END
    $$
  `);
}

/** Makes the database itself refuse edits and deletions in the transparency log. */
export async function installLogGuard(prisma: PrismaClient) {
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION openstore_refuse_log_change() RETURNS trigger AS $$
    BEGIN
      RAISE EXCEPTION 'The transparency log is append-only.';
    END;
    $$ LANGUAGE plpgsql
  `);
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE TRIGGER openstore_log_append_only
    BEFORE UPDATE OR DELETE OR TRUNCATE ON "TransparencyEntry"
    FOR EACH STATEMENT EXECUTE FUNCTION openstore_refuse_log_change()
  `);
}
