"""Scoped path-metadata adapter for verified legacy joblib artifacts.

The frozen loader still verifies hashes, types, preprocessing state and policy.
Only WindowsPath construction on POSIX is mapped to inert PureWindowsPath.
No global pathlib/joblib monkeypatches or persisted artifact changes are made.
"""
from io import BytesIO
from functools import partial
import hashlib
import os
from pathlib import PureWindowsPath
from types import FunctionType, SimpleNamespace

from joblib.numpy_pickle import NumpyUnpickler, _validate_fileobject_and_memmap


class _PortableUnpickler(NumpyUnpickler):
    def find_class(self, module, name):
        if module == "pathlib" and name == "WindowsPath":
            return PureWindowsPath
        return super().find_class(module, name)


def _load_path_metadata(stream, *, expected_sha256):
    # The caller's frozen loader passes only artifact bytes after SHA checking.
    if not isinstance(stream, BytesIO):
        raise TypeError("Verified in-memory artifact required")
    if hashlib.sha256(stream.getvalue()).hexdigest() != expected_sha256:
        raise ValueError("INCOMPATIBLE_ARTIFACT")
    with _validate_fileobject_and_memmap(stream, "", mmap_mode=None) as (source, mode):
        return _PortableUnpickler("", source, ensure_native_byte_order=True, mmap_mode=mode).load()


def load_with_portable_paths(frozen_loader, root, selection):
    if os.name == "nt":
        return frozen_loader(root, selection)
    # Execute the unchanged frozen validator with a private loader dependency.
    # Its original module/global objects are not changed, including other threads.
    load = partial(_load_path_metadata, expected_sha256=selection["artifact_sha256"])
    namespace = {**frozen_loader.__globals__, "joblib": SimpleNamespace(load=load)}
    loader = FunctionType(frozen_loader.__code__, namespace, frozen_loader.__name__,
                          frozen_loader.__defaults__, frozen_loader.__closure__)
    return loader(root, selection)
