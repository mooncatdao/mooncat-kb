# ChainStation Web Implementation Surfaces

Machine-readable index: `data/chainstation-surfaces.json`.

## Scope and evidence method

This audit reviews a compact source snapshot of MoonCatRescue ChainStation Web at commit `527e7551d3a79faa25d40b62f3594e98ac699563` on `master`. `references/upstream/chainstation-web-audit/SNAPSHOT.json` records the public repository, branch evidence, retrieval date and commands, commit, package-metadata license observation, and the exact hashes, sizes, source paths, and line ranges for all copied files.

The snapshot is deliberately small. It copies selected application, configuration, API, wallet, rendering, and deployment files but excludes the complete repository, dependencies, build output, caches, environment values, secrets, full trait JSON, and unreviewed routes. Whole-file copies make each listed surface reproducible without presenting the snapshot as a vendored application.

## System map

```text
Next route/app shell
  -> local MoonCat trait lookup (rescueOrder or catId)
  -> detail page / grid
       -> ChainStation API helpers and application route adapters
       -> image URLs and the VOX asset helper
       -> wallet, RPC, configured contract-action helpers
       -> Firebase/session configuration where needed
```

The map is evidence of source relationships, not a runtime trace. A helper can be present in the reviewed source while its API, RPC, gateway, contract, Firebase project, wallet, or deployment is unavailable or behaves differently now.

The pinned application declares Next.js 16.4.5 and React and React DOM 19.3.1. The main layout sets `suppressHydrationWarning` on the HTML element and mounts the analytics component and visitor provider.

## High-value observed flows

### MoonCat data, detail, and image flow

`lib/getMoonCatData.ts` reads the checked-in `lib/mooncat_traits.json` and matches a rescue order or lowercased Cat ID. The MoonCat detail route repeats route-input normalization and passes the matched rescue order to `lib/getMoonCatDetails.ts`. The helper fetches `${API2_SERVER_ROOT}/mooncat/traits/${rescueOrder}` with one-hour revalidation. The configured root is `https://api.mooncatrescue.com`. It reads a top-level payload with nested owner, rescuer, and name fields, normalizes addresses, trims string names, and derives `nameType` and `isAcclimated`.

`generateMetadata` uses `details.name.value` when `nameType` is `yes` and reads `hueName` and `pale` for the coat description when details are available. It builds metadata image URLs using the configured API root. The detail route also loads Sequence listing data, but the audit does not index that helper's internals.

This is mixed local and runtime evidence: the trait input is checked-in application data, while details, ownership, images, and listings depend on services or external state. The audit does not make a current trait, name, owner, image, listing, or API-availability claim.

### Filtering and search

`components/MoonCatGrid.tsx` keeps filter and page state in the URL, then calls `/api/mooncats` with GET for the all-MoonCats case or POST for a bounded set. `app/api/mooncats/route.ts` is included to show the application route boundary. This gives coding agents a concrete path from user controls to the adapter without importing all UI components or response data.

### Wallet, ownership, and contract-facing code

`lib/wagmi-config.ts`, `lib/publicClient.ts`, `lib/tokens.tsx`, and `lib/useOwnedTokens.ts` show configured wallet/RPC clients, token formatting, and owner-profile consumption. `lib/onchainActions.ts` defines atomic-batch states, serializable storage prechecks, an action invalidation marker, and predicates for failure, completion, and queue retention. The reviewed files contain no action processor or queue implementation. At this pin, `lib/onchainActions.ts` does not export `useContractActionProcessor`. `app/api/siwe-verify/route.ts` and `lib/firebase.ts` show a session-verification and Firebase-admin boundary.

Configured addresses, RPCs, or ABIs in these files are source/configuration evidence only. They do not demonstrate a connected wallet, successful signature, transaction, authenticated session, current owner, valid endpoint, or live contract result.

### Rendering and static assets

`components/MoonCatSprite.tsx` constructs an animated sprite background from an IPFS path. The plain VOX route calls `getIpfsFile` with the asset CID and a rescue-order `.vox` path. It passes the base64-encoded asset and the MoonCat hue to `public/vox.js`. The viewer converts vertex colors from sRGB to linear, uses a lighter background for black-hue MoonCats, and frames the mesh when given a single finite `zoom` value, clamped to 0.5–2. The IPFS helper implementation, VOX loader, and external responses are outside the copied evidence. The audit does not establish gateway order or availability, pixel-level output, or public-page availability.

### Build and deployment boundaries

`package.json`, Next/TypeScript settings, Firebase/App Hosting files, `.gitlab-ci.yml`, and `firebase_deploy.sh` establish intended local commands and CI/deployment configuration at the pinned revision. The package declares ESLint 9.39.5 and a `lint` script of `eslint app components lib`. GitLab's lint and build jobs invoke `npm run lint` and `npm run build`, with rules that include changes to package and job-specific configuration files. The lint rule checks that the branch differs from the default branch, and the build rule checks for `staging`. `apphosting.yaml` declares `NEXT_PUBLIC_GA_PROPERTY` for build and runtime.

No deployment, secret, CI result, or current hosting state was queried. The bounded tree search recorded in `SNAPSHOT.json` found four tracked paths under `tests/` at the pinned commit. None of the paths are in the 28 copied evidence files. The audit ran no tests and queried no test results or CI state.

## ADR and source boundaries

The audit links the application shell only to ADR 0005 as a direct conceptual web-architecture relationship. ADR 0005 is deprecated and remains an intent record; it does not prove that the pinned application implements its design, that the design was rolled out, or that any current site matches it. For any question that combines an ADR and ChainStation behavior, load `data/architecture-decisions.json` and `data/chainstation-surfaces.json` separately, then state which conclusion comes from which source.

Likewise, a pinned ChainStation source file is not a source of current deployment, live API, chain, ownership, marketplace, Firebase, or external-IPFS state. Obtain separately authorized live evidence for those questions.

## Coding-agent use

Use the `trace-chainstation-implementation` route for implementation questions. Start with the compact index and this document, then choose only the surface's named KB files and snapshot paths if source detail is necessary. Follow a UI route to its copied helper/route/config files; do not load the full snapshot, full trait table, or arbitrary application tree by default.

Stop when a request needs unreviewed source, a live service response, deployment status, current chain state, or user-specific state. The route and benchmark cases intentionally preserve those boundaries.
