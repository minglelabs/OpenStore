# Deployment

The web app runs on Vercel and the database on Supabase, both in Seoul.

## Settings

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Supabase transaction pooler (port 6543) |
| `OPENSTORE_ACTOR_KEYS` | Who may write to the log. With none set, every write is refused. |
| `OPENSTORE_DEMO` | Leave unset. It turns on fictional apps and unprotected actions. |

## Schema changes

Run this from your machine before deploying code that needs the change. Use the session pooler (port 5432), because the transaction pooler does not support schema changes.

```bash
DATABASE_URL="<session pooler URL>" pnpm db:deploy
```

It updates the schema, makes the transparency log append-only, and closes the tables to Supabase's public web API. Stop if Prisma warns about data loss.

Never run `pnpm db:seed` in production. It replaces catalog tables and adds sample cases to an empty log, and log entries cannot be deleted.
