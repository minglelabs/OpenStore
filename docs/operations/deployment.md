# Deployment

The public site is https://openstore-five.vercel.app. The iOS app uses it on devices and `localhost:3000` in the simulator (`OPENSTORE_BASE_URL` in `ios/project.yml`).

The web app runs on Vercel and the database on Supabase, both in Singapore.

The database is shared with another Mingle Labs product. OpenStore has its own `openstore` schema and its own `openstore_app` role, which owns only that schema and cannot read or change the other tables. Always connect with that role, never with `postgres`. Supabase does not expose the schema through its web API.

## Settings

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Transaction pooler (port 6543) as `openstore_app`, ending in `?schema=openstore` |
| `OPENSTORE_ACTOR_KEYS` | Who may write to the log. With none set, every write is refused. |
| `OPENSTORE_DEMO` | Leave unset. It turns on fictional apps and unprotected actions. |

## Deploy

Deploy a clean copy of `main`, so that local secret files are never uploaded:

```bash
dir=$(mktemp -d) && git archive origin/main | tar x -C "$dir" && cd "$dir" && vercel link --project openstore --yes && vercel deploy --prod
```

## Schema changes

Run this from your machine before deploying code that needs the change. Use the session pooler (port 5432), because the transaction pooler does not support schema changes.

```bash
DATABASE_URL="<session pooler URL>?schema=openstore" pnpm db:deploy
```

It updates the schema and makes the transparency log append-only. Stop if Prisma warns about data loss.

Never run `pnpm db:seed` in production. It replaces catalog tables and adds sample cases to an empty log, and log entries cannot be deleted.
