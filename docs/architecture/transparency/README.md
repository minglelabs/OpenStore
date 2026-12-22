# Transparent review and removal

OpenStore publishes every review decision and removal, with its reason. The server enforces the process, and anyone can check that the record was not changed.

## Process

| Step | Who | Enforced rule |
| --- | --- | --- |
| Submit a version | Developer | Decision due in 48 hours. Late cases are shown as overdue. |
| Reject | Operator | Needs a public statement and at least one rule from the rulebook. |
| Remove an app | Operator | Needs a rule, a statement, and 14 days of notice. |
| Emergency removal | Operator | No notice period, but only under rules marked as emergency. |
| Appeal | Developer | Once per case. Pauses a removal that has not taken effect. Due in 7 days. |
| Decide an appeal | Operator | Must be someone who has not worked on the case. |

The rulebook and time limits are in [`policy.ts`](../../../src/server/transparency/policy.ts), so each change has a public diff. Bump `policyVersion` with every change. Log entries keep the version they were decided under.

A removed app stays in the catalog with its removal reason. New installs and purchases are blocked.

## The log

`TransparencyEntry` is the only source of truth. Cases and statistics are rebuilt from it.

- `body` is the exact JSON string that was hashed.
- `hash = sha256(previousHash + "\n" + body)`, in lowercase hex.
- The first `previousHash` is 64 zeros.
- A database trigger refuses updates and deletions. Install it on every deployment with `pnpm db:guard-log`.

The iOS app downloads the log, recomputes every hash, and remembers the last head it saw. If someone rewrites history and recomputes all hashes, devices that checked the log earlier still notice.

### Limits

- A device that has never checked the log cannot detect a rewrite that happened before its first check. Publishing log heads somewhere OpenStore does not control would close this gap.
- The chain proves that entries were not changed. It cannot prove that a statement is true.
- Entries cannot be redacted. Keep personal data out of statements.

## API

| Endpoint | Returns |
| --- | --- |
| `GET /api/transparency` | Statistics and all cases |
| `GET /api/transparency/cases/{id}` | One case |
| `GET /api/transparency/policy` | Rulebook and time limits |
| `GET /api/transparency/log?after=0&limit=500` | Raw entries and the current head |
| `POST /api/transparency/events` | Records one event. Needs `Authorization: Bearer <actor key>` |

Cases can cover any [listed app](../../community/listings.md). A developer key for a listed app uses the lowercase owner of its GitHub repository as its id.

Actor keys come from `OPENSTORE_ACTOR_KEYS`, described in [`.env.example`](../../../.env.example). This is a stopgap until OpenStore has real accounts. With no keys configured, every write is refused.
