# App listings

The catalog lists open-source iOS apps from public information. A listing is not an endorsement and does not mean the developer has joined OpenStore. OpenStore links to the App Store and does not install apps.

## What qualifies

- The iOS app's own source code is public under an open-source license, and the repository is not archived.
- The app is available in the US App Store.
- The App Store seller and the repository belong to the same project.

## Add or change a listing

1. Edit [`sources.json`](../../src/server/listings/sources.json). Write the summary yourself. Do not copy App Store text, icons, or screenshots, which belong to their owners.
2. Set `permissionsPath` to the file that declares the app's `NS…UsageDescription` keys. Set `license` only when GitHub cannot detect it, after reading the license file.
3. Run `pnpm listings:refresh`. It needs the `gh` CLI and updates [`facts.json`](../../src/server/listings/facts.json).
4. Open a pull request.

The refresh stops if an app left the App Store, its repository was archived, or its license is not recognized.

## Requests from developers

Developers can ask us to correct or remove a listing through a GitHub issue. Confirm that the request comes from the project before acting on it. Honor removal requests by deleting the entry. Use the transparency log only for removals the store decides on.

## Known limits

- Permissions come from the latest source code, so the App Store build may differ. One file is read for each app, so permissions declared elsewhere are missed.
- Trackers are not checked yet.
