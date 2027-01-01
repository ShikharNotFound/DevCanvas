import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from qa_agent import TestOutcome, triage  # noqa: E402


def outcome(message, frame):
    return TestOutcome(
        name="test_fr01_x", outcome="failed", message=message, detail=f"{frame}:3: in f"
    )


def test_type_error_in_test_code_is_a_broken_test():
    msg = "TypeError: 'Locator' object is not callable"
    assert triage(outcome(msg, "test_ui.py"))[0] == "bad_test"


def test_type_error_in_app_code_is_still_the_apps_fault():
    assert triage(outcome("TypeError: bad operand", "app/main.py"))[0] == "bad_code"
