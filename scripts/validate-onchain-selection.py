#!/usr/bin/env python3
"""Offline block-selection and historical verifier regression tests."""

import importlib
import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path
from unittest.mock import patch

verify = importlib.import_module("verify-onchain-materialization")
validate = importlib.import_module("validate-onchain-materialization")
Error = verify.MaterializationError


def arguments(*options):
    with patch.object(sys, "argv", ["verify", *options]):
        args = verify.parse_args()
    verify.validate_args(args)
    return args


def block(number):
    return {"number": hex(number), "timestamp": "0x1", "hash": "0x" + "ab" * 32}


class FakeClient:
    def __init__(self, head=200, finalized=None):
        self.head = head
        self.finalized = finalized
        self.requests = []

    def call(self, method, params):
        self.requests.append((method, params))
        if method == "eth_chainId":
            return "0x1"
        if method == "eth_blockNumber":
            return hex(self.head)
        if method != "eth_getBlockByNumber":
            raise AssertionError(method)
        if params == ["finalized", False]:
            if isinstance(self.finalized, Error):
                raise self.finalized
            return self.finalized
        return block(int(params[0], 16))


class SelectionTests(unittest.TestCase):
    def test_cli(self):
        self.assertEqual(arguments().fallback_confirmations, 64)
        for depth in (31, 32, 63):
            with self.assertRaisesRegex(Error, "at least 64"):
                arguments("--fallback-confirmations", str(depth))
        for size in (32, 64):
            arguments("--representative-count", str(size))

    def test_fallback(self):
        for depth in (64, 65, 96):
            options = ["--fallback-confirmations", str(depth)]
            for unavailable in (None, Error("unsupported")):
                client = FakeClient(finalized=unavailable)
                ceiling = client.head - depth
                for extra in ([], ["--block-number", str(ceiling)], ["--block-number", "0"]):
                    record = verify.select_block(client, arguments(*options, *extra), None)
                    self.assertEqual(record["number"], int(extra[-1]) if extra else ceiling)
                    self.assertEqual(record["fallbackConfirmations"], depth)
                    self.assertNotIn("finality", record["selectionMode"])
                with self.assertRaisesRegex(Error, "fallback depth ceiling"):
                    verify.select_block(client, arguments(*options, "--block-number", str(ceiling + 1)), None)

    def test_head_boundary(self):
        for args in (arguments(), arguments("--block-number", "0")):
            with self.assertRaisesRegex(Error, "below"):
                verify.select_block(FakeClient(head=63), args, None)
            self.assertEqual(verify.select_block(FakeClient(head=64), args, None)["number"], 0)

    def test_finalized(self):
        client = FakeClient(finalized=block(170))
        self.assertEqual(verify.select_block(client, arguments(), None)["selectionMode"], "rpc-finalized-tag")
        for number in (169, 170):
            record = verify.select_block(client, arguments("--block-number", str(number)), None)
            self.assertEqual(record["number"], number)
            self.assertIsNone(record["fallbackConfirmations"])
        with self.assertRaisesRegex(Error, "provider finalized"):
            verify.select_block(client, arguments("--block-number", "171"), None)
        self.assertNotIn(("eth_blockNumber", []), client.requests)

    def test_resume_depth_boundaries(self):
        with self.assertRaisesRegex(Error, "at least 32"):
            arguments("--resume", "--fallback-confirmations", "31")
        with self.assertRaisesRegex(Error, "at least 64"):
            arguments("--resume", "--plan", "--fallback-confirmations", "63")
        original = verify.block_record(block(168), "head-minus-confirmations-fallback", 32)
        for depth in ("32", "63", "64"):
            args = arguments("--resume", "--fallback-confirmations", depth)
            client = FakeClient(finalized=block(190))
            for missing in (None, {}, {"block": None}):
                with self.assertRaisesRegex(Error, "requires a checkpoint"):
                    verify.select_block(client, args, missing)
            self.assertFalse(client.requests)
            self.assertEqual(verify.select_block(client, args, {"block": original.copy()}), original)

    def test_missing_checkpoint_cli(self):
        with (
            tempfile.TemporaryDirectory() as directory,
            patch.object(verify, "CHECKPOINT_PATH", Path(directory) / "checkpoint.json"),
            patch.object(sys, "argv", ["verify", "--resume", "--fallback-confirmations", "32"]),
            patch.dict(verify.os.environ, {"ETH_RPC_URL": "unused"}),
            patch.object(verify, "JsonRpcClient") as client,
            redirect_stderr(io.StringIO()) as errors,
        ):
            self.assertEqual(verify.main(), 1)
            self.assertIn("--resume requires", errors.getvalue())
            client.assert_not_called()

    def test_resume_manifest_preserves_checkpoint_metadata(self):
        args = arguments("--resume", "--fallback-confirmations", "32")
        pinned = verify.block_record(dict(block(168), timestamp="0x2"), "head-minus-confirmations-fallback", 32)
        pinned["legacyMetadata"] = {"depthSource": "checkpoint"}
        checkpoint = verify.init_checkpoint(pinned, args)
        before = verify.json_bytes(checkpoint)
        # FakeClient returns the same number and hash with timestamp 0x1.
        resumed = verify.select_block(FakeClient(), args, checkpoint)
        representative = {
            "status": "completed", "rows": [], "baseVerificationSucceeded": True,
            "definiteMismatchCount": 0, "mismatchCounts": {}, "incomparableCounts": {},
            "notEvaluatedCounts": {}, "comparisonCounts": {},
        }
        with (
            tempfile.TemporaryDirectory() as directory,
            patch.object(verify, "ROOT", Path(directory)),
            patch.object(verify, "REPRESENTATIVE_PATH", Path(directory) / "representative.json"),
            patch.object(verify, "file_record", return_value={}),
            patch.object(verify, "input_records", return_value=[]),
        ):
            verify.REPRESENTATIVE_PATH.write_bytes(verify.json_bytes(representative))
            manifest = verify.build_manifest(args, resumed, [], {}, representative, checkpoint, {}, None)
        self.assertEqual(verify.json_bytes(checkpoint), before)
        self.assertEqual(manifest["block"], checkpoint["block"])
        for invalid in ({"chainId": 2}, {"timestamp": 0}):
            with self.assertRaisesRegex(Error, "invalid checkpoint"):
                verify.select_block(FakeClient(), args, {"block": {**pinned, **invalid}})

    def test_legacy_resume(self):
        for mode in ("head-minus-confirmations-fallback", "explicit-block-number-at-or-before-fallback-finality"):
            original = verify.block_record(block(168), mode, 32)
            client = FakeClient(finalized=block(190))
            checkpoint = json.loads(json.dumps({"block": original}))
            resumed = verify.select_block(client, arguments("--resume"), checkpoint)
            self.assertEqual(resumed, original)
            self.assertEqual(checkpoint, {"block": original})
            self.assertEqual(client.requests, [("eth_chainId", []), ("eth_getBlockByNumber", ["0xa8", False])])
            checkpoint["block"]["number"] += 1
            with self.assertRaisesRegex(Error, "number differs"):
                verify.select_block(client, arguments("--resume"), checkpoint)
            changed = dict(original, hash="0x" + "cd" * 32)
            with self.assertRaisesRegex(Error, "resume block hash"):
                verify.select_block(client, arguments("--resume"), {"block": changed})
            with self.assertRaisesRegex(Error, "hash changed"):
                verify.verify_block_unchanged(client, changed)


class ProvenanceTests(unittest.TestCase):
    def test_archive_binding(self):
        digest = validate.HISTORICAL_MANIFEST_SHA256
        path = validate.VERIFIER_PATH
        record = {
            "path": path,
            "sha256": "bb91887b6ed2d3fdf3c3b8fcffee852884e10d7a67693517b95ac469c964c9df",
            "bytes": 53959,
        }
        source = (validate.ROOT / validate.ARCHIVED_VERIFIER).read_bytes()
        with tempfile.TemporaryDirectory() as directory, patch.object(validate, "ROOT", Path(directory)):
            archive = validate.ROOT / validate.ARCHIVED_VERIFIER
            archive.parent.mkdir(parents=True)
            current = validate.ROOT / path
            current.write_bytes(b"new verifier")
            new_digest = validate.sha256_bytes(b"new receipt")
            new = dict(record, sha256=validate.sha256_bytes(current.read_bytes()), bytes=current.stat().st_size)

            def rejected(item, receipt=digest):
                with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
                    validate.validate_input(item, receipt)

            rejected(record)
            archive.write_bytes(source)
            self.assertEqual(validate.validate_input(record, digest), path)
            rejected(dict(record, bytes=record["bytes"] + 1))
            rejected(dict(record, sha256="0" * 64))
            rejected(dict(record, path="scripts/other.py"))
            rejected(record, new_digest)
            self.assertEqual(validate.validate_input(new, new_digest), path)
            archive.write_bytes(source[::-1])
            rejected(record)
            archive.write_bytes(source)
            current.unlink()
            rejected(record)
            rejected(new, new_digest)
            with tempfile.TemporaryDirectory() as outside:
                external = Path(outside) / "verifier.py"
                external.write_bytes(b"new verifier")
                current.symlink_to(external)
                rejected(record)
                rejected(new, new_digest)


if __name__ == "__main__":
    unittest.main()
