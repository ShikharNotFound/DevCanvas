import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from developer_agent import cross_check  # noqa: E402
from qa_loop import _sources  # noqa: E402


def test_sources_ignores_folder_names_above_the_project(tmp_path):
    code = tmp_path / "build" / "dist" / "code"
    (code / "node_modules").mkdir(parents=True)
    (code / "a.ts").write_text("x")
    (code / "node_modules" / "b.js").write_text("x")
    assert list(_sources(code)) == [code / "a.ts"]


def test_cross_check_accepts_typescript_esm_and_vite_query_imports():
    files = {
        "src/a.ts": "import {b} from './b.js'\nimport s from './s.css?inline'",
        "src/b.ts": "export const b = 1",
        "src/s.css": "",
    }
    assert cross_check(files) == {}
    assert cross_check({"src/a.ts": "import x from './missing.js'"})
