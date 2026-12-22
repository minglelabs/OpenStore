import { createHash, timingSafeEqual } from "node:crypto";

import type { Actor } from "@/server/transparency/cases";

const minKeyLength = 24;

function digest(value: string) {
  return createHash("sha256").update(value, "utf8").digest();
}

/**
 * Resolves an actor from OPENSTORE_ACTOR_KEYS, a comma separated list of `role:id:key`.
 * For developers, `id` is the developer slug. Actor ids are published in the log, so
 * operators should use pseudonyms such as `reviewer-01`.
 *
 * With no keys configured, every write is refused.
 */
export function resolveActor(
  key: string | null | undefined,
  config = process.env.OPENSTORE_ACTOR_KEYS ?? "",
): Actor | null {
  if (!key || key.length < minKeyLength) return null;

  const provided = digest(key);
  let match: Actor | null = null;

  for (const item of config.split(",")) {
    const [role, id, secret, ...rest] = item.trim().split(":");

    if (rest.length || !id || !secret || secret.length < minKeyLength) continue;
    if (role !== "operator" && role !== "developer") continue;
    if (timingSafeEqual(provided, digest(secret))) match = { role, id };
  }

  return match;
}
