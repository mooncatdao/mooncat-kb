# MoonCat Color Classification

## Status and Scope

`data/color-classification.json` defines the current derived human-facing label policy used by both the full 25,440-row population index and the retained bounded visual-trait fixture. It is for search, filtering, and display. It does not replace the source fields `hueInt`, `hueName`, `pale`, or `genesis`.

The selected policy follows the accepted MoonCatRescue ADR's integer-truncated, 15-degree-shifted 30-degree hue boundaries. The policy represents those boundaries as exact start-inclusive, end-exclusive integer intervals after modulo-360 normalization. This preserves the ADR's lower-exclusive, upper-inclusive integer result: red is `[346, 360)` plus `[0, 16)`, orange is `[16, 46)`, and so on through fuchsia `[316, 346)`.

## Derived Labels

The normal circular labels are Red, Orange, Yellow, Chartreuse, Green, Teal, Cyan, Sky Blue, Blue, Purple, Magenta, and Fuchsia. `Sky Blue` deliberately normalizes the source snapshot's compact `skyblue` spelling for display; the raw `hueName` remains unchanged.

The policy considered raw `hueName`, unshifted 30-degree buckets, ADR-shifted buckets, and Genesis black/white categories. It selects the ADR-shifted buckets because they are the reviewed current-maintainer technical boundary definition. It rejects unshifted buckets because they would move the documented boundaries.

## Genesis and Pale Handling

Genesis Black and Genesis White are evaluated before circular hue classification, only when the source fields agree on the Genesis marker and the exact `1000`/`black` or `2000`/`white` sentinel pair. Those sentinels are not hue degrees and are never reduced modulo 360. If a numeric sentinel disagrees with the Genesis marker or hue name, the fixture classifier returns an `unresolved-special-sentinel` object with a null label. The population classifier raises `PopulationError` and stops generation.

`pale` is retained as a separate boolean modifier. It does not alter the derived label because this policy does not establish an exact rendering, palette, or palette-orientation rule for pale MoonCats. The fixture therefore records `paletteOrientation: "not-classified"`.

## Integration and Limits

The prototype-only question in `data/color-classification.json` at line 145
(`unresolvedQuestions[1]`) is outdated. All 25,440 population rows already
store derived colors at build time. Queries read the stored fields.

Both generators apply `mooncat-human-hue-v1` (version 1) at build time.
The policy's `scheme.derivedField` names the fixture object only. These are
row-relative paths for `catId` `0x000f53c2fd`, rescue order 1, in the sample
and [population](mooncat-population-index.md) shard `00000-00999.json`.

| Value | 64-row fixture | Population |
| --- | --- | --- |
| 200 | `visualTraits.hueInt` | `traits.hueInt` |
| `skyblue` | `visualTraits.hueName` | `traits.hueName` |
| false | `visualTraits.pale`, `colorClassification.modifiers.pale` | `traits.pale` |
| false | `visualTraits.genesis`, `colorClassification.modifiers.genesis` | `genesis` |
| `sky-blue` | `colorClassification.baseBucket` | `color.key` |
| `Sky Blue` | `colorClassification.label` | `color.label` |
| `circular-hue` | `colorClassification.kind` | `color.kind` |

For this row, fixture `colorClassification.specialCategory` is null and
`sourceHueNameRelation` is `display-normalization`. For Genesis sentinels,
`specialCategory` supplies the key instead of `baseBucket`. The fixture also
records scheme, method, modifiers and provenance. Population rows store only
key, label and kind in `color`. See the manifest for provenance and the
validation report's `colors` for scheme and version. Rescue order 7672 has
hue 225 and `pale: true` with the same Sky Blue key and label.

```sh
python scripts/query-mooncats.py --color sky-blue --count
python scripts/query-mooncats.py --color "sky blue" --count
python scripts/query-mooncats.py --hue-name skyblue --count
```

The first two commands select the same 2,217 rows by derived key or label.
The third matches raw `traits.hueName` and happens to return the same rows
at this pin. Both filters lowercase the input and stored strings for exact
comparison. Spaces and hyphens matter. `--color skyblue` and
`--hue-name "sky blue"` each return zero. Display normalization is separate
from the raw LibMoonCat comparison.

Run `python scripts/validate-color-classification.py` for policy boundary, wrap, special-sentinel, pale, and version checks. Run `python scripts/validate-visual-traits.py` to verify the retained fixture uses the policy and covers all normal buckets plus both Genesis categories. Run `python scripts/validate-mooncat-population.py` to validate policy-derived color fields across the complete generated population.

This policy is not a canonical on-chain trait list, rarity model, palette/RGB/hex record, normal-versus-inverted palette assertion, or render proof. The full population and the 64-row fixture both retain raw source fields alongside the derived display label; neither artifact proves live rendering or current chain state.
