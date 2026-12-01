"""Snapshot/compare published files. Never rewrite ML evidence or evaluate TEST."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
PROTECTED=["backend/prisma", "ml/demand/data", "ml/demand/models", "ml/demand/reports",
           "ml/demand/v2/contracts", "ml/demand/versions", "ml/demand/candidates", "ml/demand/decisions",
           "ml/demand/experiments/model_4_1_0", "ml/demand/experiments/model_4_1_1/candidates",
           "ml/demand/experiments/model_4_1_1/evaluation", "ml/demand/experiments/model_4_1_1/evaluation_demo"]

def snapshot():
    result={}
    for name in PROTECTED:
        for file in (ROOT/name).rglob("*"):
            if file.is_file() and "__pycache__" not in file.parts:
                result[file.relative_to(ROOT).as_posix()]=hashlib.sha256(file.read_bytes()).hexdigest()
    return result

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action",choices=["snapshot","check"])
    parser.add_argument("file",type=Path)
    args=parser.parse_args()
    current=snapshot()
    if args.action=="snapshot":
        args.file.parent.mkdir(parents=True,exist_ok=True)
        with args.file.open("x",encoding="utf-8") as stream:json.dump(current,stream,sort_keys=True)
    else:
        previous=json.loads(args.file.read_text(encoding="utf-8"))
        changed=sorted(k for k in previous.keys()|current.keys() if previous.get(k)!=current.get(k))
        if changed:raise SystemExit("Protected files changed: "+", ".join(changed))
    print(f"PASS: {len(current)} protected files ({args.action})")
