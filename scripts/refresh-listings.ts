/**
 * Rebuilds src/server/listings/facts.json from GitHub and Apple's public lookup API.
 * Run with `pnpm listings:refresh`. Needs an authenticated `gh` CLI.
 */
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

import sources from "../src/server/listings/sources.json";

type AppStoreRecord = {
  trackId: number;
  sellerName: string;
  version: string;
  formattedPrice?: string;
  minimumOsVersion: string;
  currentVersionReleaseDate: string;
};

const run = promisify(execFile);

async function github(endpoint: string, raw = false) {
  const { stdout } = await run(
    "gh",
    ["api", endpoint, ...(raw ? ["-H", "Accept: application/vnd.github.raw"] : [])],
    { maxBuffer: 32 * 1024 * 1024 },
  );
  return stdout;
}

async function main() {
  const ids = sources.map((source) => source.appStoreId).join(",");
  const response = await fetch(`https://itunes.apple.com/lookup?id=${ids}&country=us`);
  if (!response.ok) throw new Error(`App Store lookup failed: ${response.status}`);
  const { results } = (await response.json()) as { results: AppStoreRecord[] };
  const byId = new Map(results.map((record) => [record.trackId, record]));

  const facts = await Promise.all(
    sources.map(async (source) => {
      const store = byId.get(source.appStoreId);
      if (!store) throw new Error(`${source.slug} is no longer in the US App Store.`);

      const repo = JSON.parse(await github(`repos/${source.repo}`)) as {
        archived: boolean;
        default_branch: string;
        license: { spdx_id: string } | null;
      };
      const license =
        "license" in source && source.license ? source.license : repo.license?.spdx_id;
      if (!license || license === "NOASSERTION") {
        throw new Error(`${source.slug} has no recognized license. Set one in sources.json.`);
      }
      if (repo.archived) throw new Error(`${source.repo} is archived.`);

      const { sha } = JSON.parse(
        await github(`repos/${source.repo}/commits/${repo.default_branch}`),
      ) as { sha: string };
      let permissionKeys: string[] | null = null;

      if (source.permissionsPath) {
        const filePath = source.permissionsPath.split("/").map(encodeURIComponent).join("/");
        const file = await github(`repos/${source.repo}/contents/${filePath}?ref=${sha}`, true);
        permissionKeys = [...new Set(file.match(/NS[A-Za-z]+UsageDescription/g) ?? [])].sort();
        if (!permissionKeys.length) throw new Error(`${source.slug}: no permissions in file.`);
      }

      return [
        source.slug,
        {
          developer: store.sellerName,
          version: store.version.replace(/^v/, ""),
          price: store.formattedPrice ?? "Unknown",
          minimumOs: store.minimumOsVersion,
          releasedAt: store.currentVersionReleaseDate.slice(0, 10),
          license,
          commit: sha,
          permissionKeys,
        },
      ] as const;
    }),
  );

  writeFileSync(
    path.join(__dirname, "../src/server/listings/facts.json"),
    `${JSON.stringify(
      { checkedAt: new Date().toISOString().slice(0, 10), apps: Object.fromEntries(facts) },
      null,
      2,
    )}\n`,
  );
  console.log(`Refreshed ${facts.length} listings.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
