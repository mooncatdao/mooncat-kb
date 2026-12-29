# Contracts

Machine-readable contract data lives in `data/contracts.json`.

## Current Status

Partially verified.

The original `MoonCatRescue` Solidity source and Ethereum mainnet address are verified.

The reviewed MoonCatAcclimator ERC-721/ERC-998 wrapper address is verified from
registered marketplace/project links and the registered Etherscan source entry
in `data/sources.json`. This is a reviewed address/source identity, not a claim
about present deployment state.

The historical `MoonCatsWrapped` / `Wrapped MoonCatsRescue` (`WMCR`) wrapper address and verified source are now registered separately. Its token IDs are counter-allocated and mapping-backed; that source does not use rescue order.

The MoonCatRescue log page `Chained to the Future` is registered as official context for on-chain materialization work. It links to MoonCatReference, MoonCatTraits, MoonCatColors, MoonCatSVGs, and MoonCatAccessoryImages contract pages. Those five linked contract pages have now been verified on Etherscan for address and source identity, and are represented in `data/contracts.json`.

The five materialization contract records now include conservative role/function summaries. MoonCatColors, MoonCatSVGs, MoonCatAccessoryImages, and its separate MoonCatAccessories dependency also have compact internals reviews in data files. Those reviews do **not** duplicate full accessory definitions, current state, trait mappings, color palettes, SVG coordinate data, accessory image bytes, or full identifier tables. Exact address-matched ABI artifacts are maintained separately in `data/abi-registry/`.

The contract records also include `artifactUrls` metadata for checked source/ABI reference pages. These URLs point to Etherscan source-and-ABI pages, and for the original MoonCatRescue contract also to the registered raw GitHub Solidity source. The KB treats those URLs as references only and does not fetch artifacts from them. The exact local ABI registry is instead extracted deterministically from address-bound ABI JSON in the checked-in LibMoonCat bundle; Solidity source text, bytecode, constructor arguments, storage values, CIDs, and other artifact blobs remain unimported.

Imported source-derived protocol constants live in `data/protocol-constants.json`.

## Verified from source

The original contract source verifies:

- contract name: `MoonCatRescue`
- Solidity pragma: `^0.4.13`
- total supply constant: `25600`
- initial normal rescue supply: `25600 - 256`
- Genesis supply cap: `256`
- `imageGenerationCodeMD5` for verifying `mooncatparser.js`
- Genesis cat construction formula used by `addGenesisCatGroup()`

## Verified Addresses

- Original MoonCatRescue: `0x60cd862c9C687A9dE49aecdC3A99b74A4fc54aB6`
- Acclimated MoonCats: `0xc3f733ca98E0daD0386979Eb96fb1722A1A05E69`
- MoonCatReference: `0x0B78C64bCE6d6d4447e58b09E53F3621f44A2a48`
- MoonCatTraits: `0x9330BbfBa0C8FdAf0D93717E4405a410a6103cC2`
- MoonCatColors: `0x2fd7E0c38243eA15700F45cfc38A7a7f66df1deC`
- MoonCatSVGs: `0xB39C61fe6281324A23e079464f7E697F8Ba6968f`
- MoonCatAccessoryImages: `0x91CF36c92fEb5c11D3F5fe3e8b9e212f7472Ec14`
- MoonCatAccessories dependency: `0x8d33303023723dE93b213da4EB53bE890e747C63`
- MoonCatsWrapped: `0x7C40c393DC0f283F318791d746d894DdD3693572`

The Acclimated contract source identifies itself as `MoonCatAcclimator`, describes wrapping original MoonCats into an ERC-721/ERC-998-compliant asset, references the original MoonCatRescue contract, and mints token IDs using rescue order.

The original MoonCatRescue source exposes a public `rescueOrder` array that maps rescue-order indexes to bytes5 cat IDs. MoonCatTraits `catIdOf(uint256)` and MoonCatSVGs rescue-order overloads use that original-contract lookup. This verifies a rescue-order-to-catId lookup method, not a reverse on-chain lookup or full imported mapping table.

## Verified Materialization Function Surfaces

- MoonCatReference: on-chain documentation/reference registry with `doc`, indexed contract lookup, documentation write/update, ownership, and asset-recovery functions.
- MoonCatTraits: on-chain trait reference surface with compact and human-readable trait lookups, rescue-year/name/owner/catId lookup helpers, ERC-721 proxy ownership administration, documentation lookup, and owner administration.
- MoonCatColors: on-chain color reference surface with RGB/hue helpers, palette/color/glow/accessory-color lookup functions, owner-managed color mapping/finalization, documentation lookup, and owner administration.
- MoonCatSVGs: on-chain SVG image-generation surface with pixel/shape/SVG assembly helpers and `imageOf` overloads for cat IDs or rescue orders, plus documentation lookup and owner administration. Compact internals are documented in `docs/mooncat-svgs.md` and `data/mooncat-svg-internals.json`.
- MoonCatAccessoryImages: on-chain accessory image composition/PNG helper surface with accessorized SVG overloads, accessory PNG/placement/preparation helpers, PNG chunk helpers/constants, documentation lookup, and owner administration. Compact internals are documented in `docs/mooncat-accessory-images.md` and `data/mooncat-accessory-images-internals.json`.
- MoonCatAccessories: separate on-chain definition, management, eligibility, sale/assignment, rescue-order ownership, and mutable wear-state contract. Compact lifecycle internals are documented in `docs/mooncat-accessories.md` and `data/mooncat-accessories-internals.json`.
- MoonCatsWrapped: historical unofficial ERC-721 wrapper surface with `wrap(bytes5)`, `unwrap(uint256)`, and public cat-ID/token-ID mappings. Compact identifier behavior is documented in `docs/older-wrapper-contracts.md` and `data/older-wrapper-internals.json`.

Follow `choose-contract-surface` in order. Select a key in [contract surfaces](../data/contract-surfaces.json), check the address and status in [contracts](../data/contracts.json), then check [identifier conventions](../data/identifier-conventions.json) before translating IDs. Follow the record’s `sourceRefs` in [sources](../data/sources.json) for provenance.

Treat `usefulLookups` as discovery hints. The Acclimated identifier review cites `_wrap(address _owner, uint256 _tokenId)` for minting semantics. The [MoonCatAcclimator ABI](../data/abi-registry/acclimatedMoonCats.json) lists `wrap(uint256)` and omits `_wrap`. The [accessory lifecycle review](../data/mooncat-accessories-internals.json) groups `isEligible` under eligibility and `discontinueAccessory` under management. The [MoonCatAccessories ABI](../data/abi-registry/mooncatAccessories.json) gives `isEligible(uint256,uint256)` (rescue order, accessory ID) returning `bool` and `discontinueAccessory(uint256)` with no return value.

### Pinned materialization outputs

The [parity boundaries](../data/materialization-internals.json#L36-L54) distinguish reviewed capabilities from observations at Ethereum mainnet block `25798234`. See [verified surfaces](onchain-materialization.md#verified-surfaces) for comparisons and [full sweep and outputs](onchain-materialization.md#full-sweep-and-outputs) for stored evidence.

| Role | Output | Pinned evidence |
| --- | --- | --- |
| MoonCatTraits identity and traits | `catIdOf(uint256)` returns a bytes5 cat ID. Both `kTraitsOf` overloads return two booleans and four uint8 fields. | 25,440 rescue orders |
| MoonCatColors palette, hue and glow color | `colorsOf` returns `uint8[24]`, `hueIntOf` returns `uint16`, and `glowOf` returns `uint8[3]` RGB. | Both identifier forms for 25,440 cats. See the [first color row](../data/onchain-materialization/shards/colors/00000-00999.json#L12-L75). |
| MoonCatSVGs explicit glow | `imageOf(bytes5,bool)` and `imageOf(uint256,bool)` return SVG strings. | Explicit false had equal overload bytes and parser-structure passes for all 25,440 cats. The 48 representatives also had byte-identical explicit-true overloads. |
| MoonCatSVGs default glow | `imageOf(bytes5)` and `imageOf(uint256)` return SVG strings. | Only 48 representatives compared default output with explicit modes and the MoonCatRescue `catOwners(bytes5)` condition. |
| MoonCatAccessories and MoonCatAccessoryImages | Definition and wear records feed accessory composition. | Accessories were not requested. |

For each of the 48 representatives, the verifier checked whether all colors used in the cell-normalized SVG from `imageOf(bytes5,bool)` with glow set to `false` belonged to the RGB triples returned by `colorsOf(bytes5)`. All 48 subset checks passed. The exhaustive sweep omitted this check.

SVG records retain UTF-8 byte length, SHA-256 and Ethereum Keccak-256 digests. Structural agreement alone cannot establish byte equality. Only false assertions and `failed` comparisons count as definite mismatches. Track `incomparable` and `not-evaluated` separately. All three exhaustive surfaces recorded zero definite mismatches. The snapshot establishes neither source/compiler equivalence nor current ownership, glow, wear state or service behavior.

## Exact ABI and Event Registry

`data/contract-registry.json` represents exactly eight core materialization contracts and two structurally separate adjacent contracts. All eight core contracts and MoonCatsWrapped/WMCR have exact local address-matched ABI artifacts; CatNamer remains semantic-only because no exact address-matching ABI is present in the checked-in bundle.

`data/event-registry.json` preserves every exact event ABI entry, including inherited ERC-721/ERC-998 and administrative events, ordered/indexed parameters, overload-safe canonical signatures, contract-scoped identifier annotations, and Ethereum Keccak-256 topic0 values. `data/event-indexer-recipes.json` adds bounded rescue/adoption, naming, Acclimation, WMCR, and accessory planning guidance without claiming event completeness or current state.

See `docs/contract-abi-event-registry.md` for extraction, validation, querying, provenance, and state-boundary details. Use `scripts/query-contract-events.py` for zero-network lookup.

## MoonCatSVGs Compact Internals

The MoonCatSVGs source review confirms that `imageOf(bytes5,bool)` reads trait fields from MoonCatTraits, reads `uint8[24]` color data from MoonCatColors, builds base pixel data, optionally applies glow from the first color triple, computes a bounding box, and returns an SVG string. Rescue-order overloads require `rescueOrder < 25440` and convert through the original MoonCatRescue `rescueOrder` lookup. The no-explicit-glow bytes5 overload derives glow by comparing original `catOwners(catId)` with the stored Acclimated contract address.

The MoonCatSVGs review imports no SVG coordinate constants, pattern arrays, generated SVGs, per-cat images, or accessory composition details. Accessory image behavior is documented separately in `docs/mooncat-accessory-images.md` and remains outside the MoonCatSVGs review scope.

## MoonCatAccessoryImages Compact Internals

The MoonCatAccessoryImages source review confirms that its public image entrypoints accept a numeric rescue order, use the original MoonCatRescue lookup to obtain a bytes5 cat ID in the guarded composition path, then combine MoonCatTraits/MoonCatColors/MoonCatSVGs base MoonCat data with accessory data read through a separate MoonCatAccessories interface. The source prepares source-owned accessories into background and foreground records, emits inline base64 PNG image snippets around base MoonCat pixels, and expands the SVG bounding box to cover prepared placement.

`accessoryPNG` returns a `data:image/png;base64` string assembled from PNG chunks, source accessory image data, and MoonCatColors palette/alpha helpers. MoonCatAccessories supplies definition and owned-record data; its lifecycle is reviewed separately. Accessory taxonomy, current state, palette values, PNG bytes, and rendered results are not included. See both accessory documentation pages for the split between ownership and rendering.

## MoonCatAccessories Compact Internals

The exact `MoonCatAccessories` contract at `0x8d33303023723dE93b213da4EB53bE890e747C63` stores append-only accessory definitions and rescue-order-keyed `OwnedAccessory` records. Definition management belongs to an address; cat-owned records belong to a rescue-order identity; and authorization to buy/alter follows the current Acclimated token owner or ERC-721 approvals. These are separate concepts.

Purchase or manager assignment appends one unique definition ID to a cat's record array and consumes supply. Alteration changes only palette and z-index; zero z-index means owned but not worn. The verified source exposes no transfer, removal, or burn of cat-owned records. Managers can discontinue new supply, while the contract owner controls reversible freeze, fees, exceptional creation, and metadata—including the bit MoonCatAccessoryImages uses as its verification gate.

See `docs/mooncat-accessories.md` for lifecycle, roles, administration, and identifier boundaries. No current accessory, manager, supply, price, approval, or ownership state is imported.

## MoonCatsWrapped Identifier Internals

The verified `MoonCatsWrapped` source accepts a bytes5 `catId` in `wrap`, then assigns a separate ERC-721 token ID from a contract-local counter and stores `_catIDToTokenID` and `_tokenIDToCatID` mappings. `unwrap` uses the reverse mapping to return the cat through the original MoonCatRescue contract. The source contains no `rescueOrder` field or conversion, so WMCR token IDs are not source-confirmed rescue-order values and are not interchangeable with reviewed MoonCatAcclimator token IDs. See `docs/older-wrapper-contracts.md` and `data/older-wrapper-internals.json`.

## Not yet verified here

- direct Etherscan API artifact endpoint policy beyond source-and-ABI page links; the checked-in registry intentionally uses local bundle evidence instead
- MoonCatAccessories taxonomy, full definitions, image data, and current state
- detailed on-chain materialization internals beyond the compact MoonCatColors, MoonCatSVGs, MoonCatAccessories, and MoonCatAccessoryImages reviews
- trait derivation tables or bit-level mappings
- color palettes, hue-name tables, SVG coordinate data, accessory image bytes, and accessory ID taxonomy
- complete inventory and source review of additional historical or unofficial wrapper contracts

## Rules

- Prefer primary sources for addresses and networks.
- Keep contract role notes separate from exact address data.
- Add further accessory or related contracts only through exact-address, source-backed focused reviews.
