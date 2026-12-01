import hashlib
from io import BytesIO
from pathlib import PureWindowsPath, WindowsPath
import unittest
from unittest.mock import patch

import joblib
from v2.portable_artifact import _load_path_metadata


class _WindowsMetadata:
    def __reduce__(self):
        return WindowsPath, ("C:/historical/model",)


class PortableArtifactTests(unittest.TestCase):
    def test_windows_metadata_stays_inert_and_original_bytes_are_preserved(self):
        stream = BytesIO()
        joblib.dump({"root": _WindowsMetadata()}, stream, compress=3)
        original = stream.getvalue()
        result = _load_path_metadata(BytesIO(original), expected_sha256=hashlib.sha256(original).hexdigest())
        self.assertIs(type(result["root"]), PureWindowsPath)
        self.assertEqual(str(result["root"]), r"C:\historical\model")
        self.assertEqual(stream.getvalue(), original)

    def test_wrong_hash_never_reaches_deserialization(self):
        with patch("v2.portable_artifact._PortableUnpickler.load") as load:
            with self.assertRaisesRegex(ValueError, "INCOMPATIBLE_ARTIFACT"):
                _load_path_metadata(BytesIO(b"untrusted"), expected_sha256="0" * 64)
            load.assert_not_called()


if __name__ == "__main__":
    unittest.main()
