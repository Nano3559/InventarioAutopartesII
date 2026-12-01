"""Persist the predeclared C variant using TRAIN only. Never promote or score it."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import platform
import re
import sys

import joblib
import numpy as np
import pandas as pd
import sklearn
from threadpoolctl import threadpool_limits

sys.path.insert(0, str(Path(__file__).resolve().parent))
import run_temporal as training

HISTORICAL_SHA = "7b0e108076294f8a18798b3e3c7745385a9b7ce24999c1f9b5c4e6bcbd0c1667"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main(run_id):
    if not re.fullmatch(r"c-train-[A-Za-z0-9_-]{1,40}", run_id):
        raise ValueError("INVALID_RUN_ID")
    root = training.EXPERIMENT
    historical_bytes = (root / "evaluation/temporal-01.json").read_bytes()
    if sha(historical_bytes) != HISTORICAL_SHA:
        raise ValueError("HISTORICAL_INTEGRITY")
    historical = json.loads(historical_bytes)
    config_bytes = (root / "configs/protocolo.json").read_bytes()
    feature_bytes = (root / "features/lag_features.py").read_bytes()
    if (sha(config_bytes) != historical["protocolSha256"]
            or sha(feature_bytes) != historical["codeSha256"]["features"]
            or sha(Path(training.__file__).read_bytes()) != historical["codeSha256"]["runner"]):
        raise ValueError("PROTOCOL_INTEGRITY")
    config = json.loads(config_bytes)
    if config["variants"]["C"] != {"derived": True, "regularized": False}:
        raise ValueError("UNEXPECTED_C_VARIANT")
    versions = {"python": platform.python_version(), "scikit-learn": sklearn.__version__,
                "numpy": np.__version__, "pandas": pd.__version__, "joblib": joblib.__version__}
    if (platform.python_implementation() != "CPython" or sys.version_info[:2] != (3, 11)
            or any(versions[k] != historical["versions"][k] for k in versions if k != "python")):
        raise ValueError("INCOMPATIBLE_LIBRARY_VERSIONS")
    directory = root / "candidates" / run_id
    report_path = root / "evaluation" / (run_id + ".json")
    if directory.exists() or report_path.exists():
        raise FileExistsError("Do not overwrite a published candidate")
    rows, label_dates = training.load_train(config)
    if any(date > training.cutoff(training.offset(training.PERIOD[1], 1)) for date in label_dates.values()):
        raise ValueError("UNCLOSED_TRAIN_LABEL")
    columns = training.FEATURES + training.DERIVED
    x = training.lag_features(training.frame(rows))[columns]
    y = np.array([float(row[training.TARGET]) for row in rows])
    if not np.isfinite(y).all() or (y < 0).any():
        raise ValueError("INVALID_TRAIN_TARGET")
    pipeline = training.forest(config, "C")
    with threadpool_limits(limits=2):
        pipeline.fit(x, y, randomforestregressor__sample_weight=training.family_weights(rows))
    directory.mkdir(parents=True)
    artifact = directory / "candidate.joblib"
    joblib.dump({"pipeline": pipeline, "featureOrder": columns, "variant": "C",
                 "status": "EXPERIMENTAL_NOT_ACTIVE"}, artifact, compress=3)
    report = {"runId": run_id, "variant": "C", "status": "EXPERIMENTAL_NOT_ACTIVE",
              "recordedAt": datetime.now(timezone.utc).isoformat(), "partition": "TRAIN",
              "period": training.PERIOD, "trainRows": len(rows), "featureOrder": columns,
              "target": training.TARGET, "versions": versions,
              "historicalEvaluationSha256": HISTORICAL_SHA, "protocolSha256": sha(config_bytes),
              "featureCodeSha256": sha(feature_bytes), "trainingCodeSha256": sha(Path(__file__).read_bytes()),
              "artifact": {"file": artifact.relative_to(root).as_posix(), "sha256": sha(artifact.read_bytes())},
              "validationScored": False, "testScored": False, "promoted": False,
              "limitations": ["New final fit of predeclared C, not recovery of a historical artifact.",
                              "No new accuracy claim or model selection. Official 4.0.0 remains active."]}
    with report_path.open("x", encoding="utf-8") as stream:
        json.dump(report, stream, indent=2, allow_nan=False)
        stream.write("\n")
    print(json.dumps({"manifest": str(report_path), "manifestSha256": sha(report_path.read_bytes()),
                      "artifactSha256": report["artifact"]["sha256"], "trainRows": len(rows)}), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run-id", required=True)
    main(parser.parse_args().run_id)
