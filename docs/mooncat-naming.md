# MoonCat Naming System

## Scope

This page documents a source-bounded naming consumer model. It describes the
original MoonCatRescue naming storage and event surface, the generated local
snapshot, display/moderation boundaries, and adjacent CatNamer context. For
maintained finalized current-name and history artifacts, see
[`docs/name-index-integration.md`](name-index-integration.md). This KB does
not provide its own live event indexer, RPC client, or sync path.

## Original contract semantics

The original MoonCatRescue contract stores its canonical name value in
`catNames(bytes5) => bytes32`. It exposes `catNames`, `getCatNames()`, the
name field through `getCatDetails`, and `nameCat(bytes5,bytes32)`.

`nameCat` requires that `msg.sender == catOwners[catId]`, that the stored name
is zero, and that the cat has no active adoption offer. It stores the supplied
`bytes32` and then emits `CatNamed(bytes5 indexed catId, bytes32 catName)`.
An EOA owner can make that call directly. When the original MoonCat is owned
by another contract, that owning contract must make the call or expose a path
that makes it.

Consequently, a nonzero stored name is permanent in this storage model, while
duplicate names are permitted because there is no global uniqueness check.
The protocol accepts arbitrary `bytes32` values, not only valid UTF-8 strings.

### All-zero edge case

An all-zero `bytes32` still produces a `CatNamed` event, but leaves storage at
zero. It therefore does not consume the one-time naming state and repeated
zero-name events remain possible. Event presence alone is not a current-name
proof.

## Naming evidence decisions

Apply the [original write rules](../data/mooncat-naming.json#L41-L52) and
[finalized index rules](../data/name-index-integration.json#L65-L91) together.
First match chain, original contract address and bytes5 cat ID. Verify any
rescue-order mapping, source revision, integrity and canonical finality.
If identity is unresolved, give only the conditional rule. Check coverage
for absence, totals, ordering and exhaustive history. One trusted positive
can establish persistence independently of unrelated history.
The examples below are hypothetical. Nonzero means any set bit in the
correctly decoded stored bytes32, even if display text is missing or redacted.

| Evidence or question | Supported conclusion | Limit and next check |
| --- | --- | --- |
| Trusted finalized storage, index record or [authenticated finalized log](#event-consumer-record) establishing a nonzero value | The same raw value persists under unchanged original semantics because the zero gate cannot reopen. | Cite the evidence boundary. No replay or fresh read is needed for persistence. For a fresh observation, separately verify `catNames` at a stated block. |
| Trusted zero `catNames` read at block B | Storage was zero at B. | A later write can change it. Verify ownership and offer status separately for eligibility. |
| Population `name: null` at one pin, successful finalized write later | The later value can fill the gap. | The earlier null cannot establish present absence. Check the later revision and raw record. |
| Missing cat in a complete finalized nonblank list | No successful name recorded through that cutoff. | Confirm inclusion rules and lookup key before drawing even this bounded conclusion. Check newer coverage for later writes. |
| Unavailable, filtered or incomplete source | Status unknown from that lookup. | Recover the relevant artifact or verify storage. Do not substitute zero. |
| One or several distinct canonical all-zero events | Each leaves storage zero and allows another attempt subject to ownership and offer checks. | Retain each event once. Check for later success before inferring continued absence. |
| Provisional nonzero log removed by a reorg | No enduring write established by that log. | Roll back its effects and check the replacement branch for finalized evidence. |
| Subsequent canonical finalized nonzero after zeros or a discarded attempt | Apply the persistence rule to that success alone. | Exclude blanks and orphaned logs from successful naming order. |
| Named count or newest success in the pin | Use the [pinned inputs](mooncat-population-index.md#finalized-naming-snapshot) for the metadata named-cat count or maximum canonical position among detailed successes. | Cite the revision. Metadata gives a scan start but no end block or hash. The last success cannot establish that endpoint. |
| Current named count | A complete finalized snapshot counts distinct successfully named cats through its cutoff. The set can grow. | Verify coverage through the requested head and report finality lag. Event totals and visible strings cannot answer this. |
| Newest naming now | In a covered window, take the last successful write in canonical order below. Later successes can change the leader. | State window and cutoff. Break timestamp ties by chain position. For newest overall verify the entire suffix through the target, extending backward if no success appears. |
| Conflicting payloads at one canonical identity, a second finalized success for one cat (even identical bytes), a later zero event or disappearance across comparable complete pins | Suspend the conclusion and investigate the invariant violation. | Recheck identity, revisions, hashes for corruption, raw decoding, branch and finality against trusted evidence. Never prefer a later file by default. |

## Event-consumer record

Persist an event record with at least:

- `chainId`, `blockHash`, finality and removal status for branch tracking;
- `contractAddress`, `catId`, and raw `catName`/`nameRaw` as bytes32 hex;
- a `decodeStatus` and an optional decoded display string;
- `transactionHash` and `logIndex` as the event identity;
- `blockNumber`, `transactionIndex`, and `logIndex` for canonical ordering;
- a `stateEffect` such as `stored-nonzero-name` or `zero-name-no-storage-change`.

Retain raw bytes even when a display decoder cannot produce a safe string. Do
not turn invalid bytes into replacement-character text and call that the exact
on-chain name. UTF-8 decoding and platform moderation are presentation layers:
the official documentation describes invalid-byte handling and off-chain
redaction, while the original contract retains the underlying bytes.

An ABI describes log shape. Even a fabricated payload can decode. For a
supplied log, use trusted receipt evidence to match the successful transaction
hash and position in the correct chain and block hash, then verify the exact
emitter, topics and data at the block-wide log index. Check that the block
is canonical and finalized before applying the original store-before-emit
rule. A trusted finalized index record can establish the write independently.
Reconstruction is distinct from a storage read. The event omits the caller. Index `namer`
identifies the transaction sender, which may differ from the immediate
contract caller, beneficial owner or human chooser.

Within chain and contract scope, track block hashes, undo removed logs,
deduplicate by transaction hash plus log index on the surviving branch and
replay from a finalized checkpoint. Sort numerically by block number, then
transaction index, then log index. A global one-based `namedOrder` requires
the complete successful prefix or a trusted prior rank and gap-free updates.
For exhaustive history include blanks from the reviewed scan boundary through
the stated cutoff. The local population pin omits that ledger.

## Preferred API event ingestion (optional)

`data/api-endpoints.json` documents the preferred MoonCatRescue API entry
`mooncatrescue.get.events`: `GET /events`. A downstream consumer may use that
documented request surface as one optional ingestion route for `CatNamed`:

- `contract` accepts an Ethereum address; use the original MoonCatRescue
  contract address when that is the intended event scope.
- `event` filters records by event name; use `CatNamed` only when the consumer
  wants that event category.
- `mooncat` accepts a bytes5 `catId` (`0x` plus 10 hex characters) or decimal
  rescue index from 0 through 25,439.
- `limit` has a documented range of 1 through 500.
- `start_after` is documented as a block number and event log index separated
  by a `hypen` (the spelling used by the endpoint manifest).

This is request-shape guidance from the checked-in endpoint manifest, not a
service guarantee. It does not establish current API uptime, complete event
coverage, canonical ordering, reorg behavior, response contents or freshness,
current chain state, or equivalence to direct logs or current `catNames`
storage. Retain the event record and finality rules above even when an API
response is available.

## IDs and current state

`CatNamed` carries a bytes5 `catId`, not a rescue order. A consumer may enrich
it through a separately source-backed mapping (the checked trait snapshot,
LibMoonCat, documented API, or original-contract rescue-order lookup), but
must not invent the conversion from the bytes alone.

For a revision-bounded finalized name, canonical finalized history, naming
order/year, namer, or blank-event history, prefer the reviewed MoonCatDAO
name-index integration and its finalized artifacts. Reviewed metadata can
answer bounded totals even when the local pin lacks individual events.
Seek separate authorization for a fresh storage observation, current ownership
or offer eligibility, or coverage beyond the available reviewed evidence.
The official named-MoonCats page shows a display count that can change.

## Checked-in naming snapshot

`data/mooncat-names.json` is generated from the local 25,440-row
`mooncat_traits.json` reference. It contains all 1,225 name-bearing source
rows: 1,207 source strings and 18 boolean invalid/unparsed markers. It keeps
the exact `nameRaw` bytes32 values, `rescueOrder`, `catId`, `namedOrder`, and
`namedYear`; string names are retained exactly as present in the source and
markers have `decodedName: null`.

Run:

```sh
python scripts/generate-mooncat-names.py --check
python scripts/validate-mooncat-names.py
```

This is a checked-in historical/source-comparison snapshot, not current
contract truth, maintained finalized event history, display-policy evidence, or
a live completeness claim. It remains useful for deterministic comparison to
its `mooncat_traits.json` source, but is not the preferred maintained current
finalized naming source where the name-index artifacts are available.

## Maintained finalized naming artifacts

The separately maintained CC0-1.0 MoonCatDAO name-index repository provides
the preferred reviewed source for finalized current names and canonical
`CatNamed` history. Its `data/events.jsonl` is canonical finalized history and
its finalized current-name files are derived from that ledger. Blank events
remain in history but do not create current-name records.

See [`docs/name-index-integration.md`](name-index-integration.md) and
[`data/name-index-integration.json`](../data/name-index-integration.json) for
artifact selection, provisional/live exclusion, revision-bound freshness, and
implemented full-population-index guidance. Original protocol semantics in this
document remain the source for `nameCat`/`catNames` behavior.

## CatNamer boundary

CatNamer at `0x6103760180D12eE883b93C988D0bEbbab51f3668` is adjacent utility
context. Official helper material describes a flow that de-acclimates an
Acclimated MoonCat, names it through original MoonCatRescue, and re-acclimates
it; related material also describes naming-rights sale flows. It does not
replace original `catNames` as the canonical permanent-name storage and is not
one of the eight core materialization contracts. Its current state, complete
ABI, transactions, and sale activity remain out of scope.

## Sources and limitations

See `data/mooncat-naming.json` and `data/sources.json` for the exact source
registry. A user-supplied assertion about a large number of repeated empty-name
events is intentionally not promoted here: it has not been independently
verified from chain/event evidence.
