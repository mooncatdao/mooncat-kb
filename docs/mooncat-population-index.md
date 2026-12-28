# Full MoonCat Population Index

## Status and layout

`data/mooncat-population/manifest.json` describes a deterministic generated
view of all 25,440 collection members. It is a joined lookup over registered
source files, not a new independent source of truth and not a live-state
artifact.

Rows are split into 26 fixed rescue-order shards under
`data/mooncat-population/shards/`. The first 25 shards hold 1,000 rows each;
the last covers rescue orders 25,000 through 25,439. The manifest records every
range, row count, byte size, and SHA-256. Fixed rescue-order boundaries keep a
new finalized name localized to its shard plus the manifest, validation report,
and pinned name-index inputs.

Each compact row contains:

- native bytes5 `catId` and source-backed `rescueOrder`;
- selected raw visual traits: `rescueYear`, `hueInt`, `hueName`, `pale`,
  `facing`, `expression`, `pattern`, and `pose`;
- canonical released-Genesis membership;
- derived `color.key`, `color.label` and `color.kind`;
- canonical-derived rescue/history bucket keys;
- community-curated character-category keys; and
- a detailed finalized name-index record, or `null` when absent from the pinned list.

Field-group provenance and trust are stored once in the manifest instead of
being repeated on every row. The existing 64-row
`data/mooncat-visual-traits.sample.json` remains a lightweight fixture with its
original schema and validation contract.

## Source priority and trust

The generator selects identities and raw visual fields from the checked-in
`mooncat_traits.json` reference, then compares selected fields on every row with
LibMoonCat. It uses mooncatparser only as a nonempty renderability check; parser
pixels and colors are not promoted into trait or palette data.

Released Genesis membership comes from `data/genesis-cats.json` and must equal
the 96 source markers and the Genesis rescue bucket. Rescue/history bucket
membership comes from `data/rescue-buckets.json`. Character categories come
from `data/character-cat-index.json` and remain community-curated,
noncanonical classifications. They have zero overlap with released Genesis
membership in the committed build.

Color keys and labels are derived under `mooncat-human-hue-v1` from
`data/color-classification.json`. Raw hue, pale, and Genesis evidence remains in
the row. See the [fixture and population field comparison](color-classification.md#integration-and-limits)
for filter examples. A color label is not an on-chain trait, RGB/hex palette, rarity claim,
or rendering proof.

## Finalized naming snapshot

`references/upstream/name-index/` contains only `current-names.json`,
`metadata.json`, and `SNAPSHOT.json`, pinned to MoonCatDAO/name-index commit
`5d3b265613e987e4ca2c32e2afd7edf3178a146a` under CC0-1.0. Event history,
pending events, `*-live.json`, webhook state, and reports are not vendored.

Every current-name record maps to exactly one population row through both
`catId` and `rescueOrder`. Detailed immutable fields are preserved without
inventing absent `text`. Blank events never become current-name records.
`data/mooncat-names.json` is compared by raw bytes32 plus identifiers: all
1,225 overlapping rows match the pinned finalized snapshot, which has eight
additional finalized names at this revision.

Refresh only from an explicit local checkout:

```sh
python scripts/import-name-index-snapshot.py --source /path/to/name-index
python scripts/generate-mooncat-population.py
python scripts/diff-mooncat-population.py
python scripts/validate-mooncat-population.py
```

The importer validates the repository package identity, CC0-1.0 license,
finalized artifact shape, metadata, identifiers, hashes, and monotonic naming
invariant without network access. A newly named previously unnamed cat is an
allowed addition. Removing a finalized name or changing a previously finalized
nonblank `nameRaw` is fatal and requires investigation.

## Generation and validation

Generate or compare deterministic artifacts with:

```sh
python scripts/generate-mooncat-population.py
python scripts/generate-mooncat-population.py --check
python scripts/validate-mooncat-population.py
python scripts/diff-mooncat-population.py --check
```

The validator checks all eight top-level fields on every one of the 25,440
rows against local inputs and derivations. The manifest lists input hashes
and field provenance. The linked validation report records counts and exceptions.

1. `catId` matches the unique bytes5 ID in `mooncat_traits.json`.
2. `rescueOrder` matches the source value and array position (0–25,439).
3. `traits` equals the eight raw source fields listed above.
4. `genesis` agrees with released membership and the source marker (96 cats).
5. `color` equals the policy result recomputed from source hue fields and Genesis membership.
6. `rescueBuckets` matches the rescue bucket index by rescue order.
7. `characterCategories` matches the community index by rescue order.
8. The validator compares `name` to the pinned finalized record by rescue order (1,233 records, 24,207 nulls). The generator also checks each name record’s `catId` against the source row at that order.

Generation and validation each send only the 25,440 `catId` and
`rescueOrder` pairs through stdin to one Node process. Identity, range, membership, source-hash, naming and parser
failures are fatal. LibMoonCat
`parseCatId`, `getRescueOrder` and `getMoonCatIdByRescueIndex` must reproduce
the identity and round trip. The separate mooncatparser check requires rows
and non-null pixels. It establishes no pixel or palette equivalence.

For every row, the LibMoonCat `getTraits('extended', id)` comparison covers
`rescueOrder` → `rescueIndex`, `hueInt` → `hueValue`, `hueName` → `hue`, plus
same-name `catId`, `rescueYear`, `pale`, `facing`, `expression`, `pattern`,
`pose` and `genesis` (absent source marker defaults to false). Full row
coverage applies to these selected comparisons. LibMoonCat does not verify
the derived color, bucket or category joins, or names. Recomputing the
local joins demonstrates consistency with the pinned inputs only.

Representational trait disagreements do not overwrite either source. The
compact `validation-report.json` lists every affected MoonCat and groups repeat
patterns. The committed build records 2,524 differences across 2,511 cats:
2,218 `hueName` differences and 306 `hueInt` differences. These include the
known `skyblue`/`skyBlue` representation and Genesis sentinel differences as
well as all other full-population hue comparisons.

## Querying

The query CLI reads only the generated manifest/shards:

```sh
python scripts/query-mooncats.py --rescue-order 0
python scripts/query-mooncats.py --cat-id 0x00d658d50b --json
python scripts/query-mooncats.py --genesis --count
python scripts/query-mooncats.py --character-category pinkPanther --count
python scripts/query-mooncats.py --color "Sky Blue" --pale --count
python scripts/query-mooncats.py --named --name-text MoonCat --json
```

Filters cover rescue year, raw hue, derived color, pale, facing, expression,
pattern, pose, Genesis, character category, rescue bucket, named/unnamed, and
case-insensitive exact decoded name text. Duplicate names are allowed, so name
queries return all matching rows subject to the display `--limit`; `--count`
always counts the complete match set. `--provenance` adds field-group provenance
to JSON output.

## Static, monotonic, and excluded fields

Static source inputs change only through a deliberate source review and
regeneration. Finalized nonblank names are immutable per cat, but the named
population grows monotonically and therefore has an explicit pinned revision.
Use the [naming evidence table](mooncat-naming.md#naming-evidence-decisions)
for pinned values, nulls, counts and ranking.
The index excludes current ownership, balances, accessory ownership/wear,
marketplaces, prices, sales, bids, live API/RPC/chain state, provisional names,
and complete `CatNamed` history.
