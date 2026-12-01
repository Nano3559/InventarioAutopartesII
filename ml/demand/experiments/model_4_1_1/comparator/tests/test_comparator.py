import copy
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

COMPARATOR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(COMPARATOR))
from compare_models import comparison
from feature_adapter import adapt, outside_range, select_snapshot
from model_loader import checked_bytes, load_models, validate_versions
from features.lag_features import DERIVED, lag_features
from v2.scenario_data import frame
from v2 import calendar2026_runtime as runtime


class ComparatorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.release, cls.snapshots, cls.models, _ = load_models()
        cls.entry = cls.snapshots["calendar-2026-53-6-november"]

    def test_three_verified_models_and_experimental_candidate(self):
        self.assertEqual(list(self.models), ["4.0.0", "4.1.1 C", "4.1.1 D"])
        self.assertEqual(self.models["4.0.0"]["sha256"], self.release["artifactSha256"])
        self.assertIsNotNone(self.models["4.1.1 C"]["pipeline"])
        self.assertEqual(len(self.models["4.1.1 C"]["sha256"]), 64)
        self.assertEqual(len(self.models["4.1.1 D"]["sha256"]), 64)
        self.assertEqual(self.models["4.1.1 D"]["features"][-3:], DERIVED)

    def test_modified_manifest_never_reaches_deserialization(self):
        with patch("model_loader.RELEASE_SHA256", "0" * 64), patch("model_loader.joblib.load") as deserialize:
            with self.assertRaisesRegex(ValueError, "INTEGRITY_MISMATCH"):
                load_models()
            deserialize.assert_not_called()
        with self.assertRaisesRegex(ValueError, "INTEGRITY_MISMATCH"):
            checked_bytes(COMPARATOR / "model_loader.py", "0" * 64)
        with patch("model_loader.C_MANIFEST_SHA256", "0" * 64), patch("model_loader.joblib.load") as deserialize:
            with self.assertRaisesRegex(ValueError, "INTEGRITY_MISMATCH"):
                load_models()
            deserialize.assert_not_called()

    def test_patch_compatibility_keeps_strict_library_and_integrity_guards(self):
        _, _, _, versions = load_models()
        historical = {**versions, "python": "3.11.0"}
        for python in ("3.11.0", "3.11.9"):
            validate_versions({**versions, "python": python}, self.release["versions"], historical)
        for python in ("3.12.0", "3.10.9", "3.11.0rc1"):
            with self.assertRaisesRegex(ValueError, "INCOMPATIBLE_LIBRARY_VERSIONS"):
                validate_versions({**versions, "python": python}, self.release["versions"], historical)
        for library in ("scikit-learn", "numpy", "pandas", "joblib"):
            with self.assertRaisesRegex(ValueError, "INCOMPATIBLE_LIBRARY_VERSIONS"):
                validate_versions({**versions, library: "unsupported"}, self.release["versions"], historical)
        with patch("model_loader.platform.python_version", return_value="3.12.0"), patch("model_loader.joblib.load") as deserialize:
            with self.assertRaisesRegex(ValueError, "INCOMPATIBLE_LIBRARY_VERSIONS"):
                load_models()
            deserialize.assert_not_called()

    def test_saved_demo_emissions_match_without_opening_outcomes_or_test(self):
        demo = COMPARATOR.parent / "evaluation_demo"
        manifest = json.loads(checked_bytes(demo / "cohort_manifest.json", "d83e6958562e6e58090b16300bb1d86469a66a2f598661060424dc8031609b90"))
        inputs = json.loads(checked_bytes(demo / "inputs_without_outcomes.json", manifest["inputSha256"]))
        saved = json.loads(checked_bytes(demo / "predictions.json", "62aecd939dc573a57c4a4f5d065d2e15d537a09715416d4d32724ec354084d23"))
        self.assertEqual(len(inputs), 504)
        self.assertTrue(all("target_ventas_mes" not in row and "observed" not in row for row in inputs))
        original = frame(inputs)
        expanded = lag_features(original)
        for name in ("4.0.0", "4.1.1 D"):
            model = self.models[name]
            predictions = np.maximum(0, model["pipeline"].predict(expanded[model["features"]]))
            expected = [row["methods"][name]["forecastUnits"] for row in saved["rows"]]
            np.testing.assert_allclose(predictions, expected, rtol=1e-12, atol=1e-12)

    def test_all_catalog_snapshots_and_common_input(self):
        self.assertEqual(len(self.snapshots), 168)
        for snapshot in self.snapshots.values():
            original, expanded, reason = adapt(snapshot)
            self.assertIsNone(reason)
            self.assertEqual(list(original.columns), self.release["features"])
            self.assertTrue(original.equals(expanded[original.columns]))
        original, expanded, _ = adapt(self.entry)
        np.testing.assert_allclose(expanded[DERIVED].iloc[0], [254 / 3, np.std([50, 74, 130]), 0])

    def test_determinism_and_equivalence_with_official_runtime(self):
        result = comparison(self.entry, self.release, self.models)
        self.assertEqual(result, comparison(self.entry, self.release, self.models))
        official, _ = runtime.engine().estimate(self.entry["features"])
        self.assertEqual(official["salesUnits"], result["models"][0]["forecastUnits"])
        self.assertAlmostEqual(result["models"][2]["absoluteDifferenceUnits"], 7.15)
        self.assertEqual(result["models"][1]["status"], "OK")
        self.assertIsNone(result["models"][1]["reason"])
        self.assertIsNotNone(result["models"][1]["forecastUnits"])
        self.assertIsNone(result["observedUnits"])

    def test_shared_gate_and_missing_history(self):
        ineligible = next(s for s in self.snapshots.values() if outside_range(s, self.release["bounds"]))
        guarded = comparison(ineligible, self.release, self.models)
        self.assertEqual([m["status"] for m in guarded["models"]], ["ABSTAINED", "ABSTAINED", "ABSTAINED"])
        self.assertTrue(all(m["forecastUnits"] is None for m in guarded["models"]))
        self.assertEqual(guarded["models"][2]["reason"], "OUTSIDE_TRAINING_RANGE")
        broken = {**self.entry, "history": []}
        self.assertEqual(comparison(broken, self.release, self.models)["models"][0]["reason"], "UNAVAILABLE_REQUIRED_FEATURE")

    def test_invalid_input_and_snapshot_selection(self):
        self.assertIs(select_snapshot(self.snapshots, "2026-11", 53, 6), self.entry)
        self.assertIs(select_snapshot(self.snapshots, None, snapshot_id=self.entry["baseSnapshotId"]), self.entry)
        for month in ("2026-10", "2026-12"):
            with self.assertRaisesRegex(ValueError, "SNAPSHOT_MISMATCH_OR_UNAVAILABLE"):
                select_snapshot(self.snapshots, month, 53, 6)
        broken = copy.deepcopy(self.entry)
        broken["history"][0]["unidades_por_menor"] += 1
        with self.assertRaisesRegex(ValueError, "INCONSISTENT_SNAPSHOT_HISTORY"):
            adapt(broken)
        broken["features"]["mes_cos"] = float("inf")
        with self.assertRaisesRegex(ValueError, "INVALID_SNAPSHOT_VALUE"):
            adapt(broken)

    def test_streamlit_cards_render(self):
        from streamlit.testing.v1 import AppTest

        app = AppTest.from_file(str(COMPARATOR / "streamlit_app.py"), default_timeout=30).run()
        self.assertFalse(app.exception)
        self.assertEqual([card.label for card in app.metric], ["4.0.0", "4.1.1 C", "4.1.1 D"])
        self.assertEqual(app.title[0].value, "Comparador experimental de modelos predictivos")
        self.assertEqual(app.warning[0].value, "Una diferencia entre pronósticos no demuestra mayor precisión")
        self.assertEqual(app.metric[0].value, "87.17 u.")
        self.assertRegex(app.metric[1].value, r"^\d+\.\d{2} u\.$")
        self.assertEqual(app.metric[2].value, "80.02 u.")
        self.assertEqual(app.selectbox[2].value, "2026-11")
        app.selectbox[0].select(6).run()
        app.selectbox[1].select(5).run()
        self.assertFalse(app.exception)
        self.assertTrue(all(card.value == "Sin pronóstico" for card in app.metric))
        self.assertIn("stock_vendible_al_corte_unidades", app.warning[1].value)
