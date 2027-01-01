"""Offline tests for the Gate's styling check:  python -m pytest Agents/tests -q"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from gate import check_styles

CARD = """export const Card = ({ on }) => (
  <div className={`bg-white rounded-xl p-4 ${on ? 'scale-105' : 'scale-100'}`}>
    <span className="text-gray-400 flex">x</span>
  </div>
);"""


def _project(root: Path, files: dict) -> Path:
    for name, text in files.items():
        (root / name).parent.mkdir(parents=True, exist_ok=True)
        (root / name).write_text(text, encoding="utf-8")
    return root


def test_tailwind_classes_without_tailwind_fail(tmp_path):
    code = _project(
        tmp_path,
        {
            "frontend/package.json": "{}",
            "frontend/src/index.css": ".card { color: red; }",
            "frontend/src/Card.tsx": CARD,
        },
    )
    status, message, suspects = check_styles(code)
    assert status == "failed"
    assert suspects == ["frontend/src/Card.tsx"]
    assert "scale-105" in message


def test_configured_tailwind_passes(tmp_path):
    code = _project(
        tmp_path,
        {
            "package.json": json.dumps({"devDependencies": {"tailwindcss": "^3.4.0"}}),
            "postcss.config.js": "export default {}",
            "src/index.css": "@tailwind utilities;",
            "src/Card.tsx": CARD,
        },
    )
    assert check_styles(code)[0] == "passed"


def test_installed_but_not_wired_fails(tmp_path):
    code = _project(
        tmp_path,
        {
            "package.json": json.dumps({"devDependencies": {"tailwindcss": "^3.4.0"}}),
            "src/Card.tsx": CARD,
        },
    )
    assert check_styles(code)[0] == "failed"


def test_hand_written_classes_pass(tmp_path):
    code = _project(
        tmp_path,
        {
            "package.json": "{}",
            "src/index.css": ".modal-overlay {} .actions {} .flex-col {}",
            "src/M.jsx": '<div className="modal-overlay"><div className="actions flex-col" /></div>',
        },
    )
    assert check_styles(code)[0] == "passed"
