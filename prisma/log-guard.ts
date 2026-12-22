import type { PrismaClient } from "@prisma/client";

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
