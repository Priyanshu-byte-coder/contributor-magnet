import os
from pathlib import Path
import subprocess
import sys

import pytest


def run_cli(text, label=None):
    env = os.environ.copy()
    env.pop("COUNT_LABEL", None)
    if label is not None:
        env["COUNT_LABEL"] = label
    return subprocess.check_output(
        [sys.executable, str(Path(__file__).with_name("wordcount.py")), text],
        text=True,
        env=env,
    ).strip()


@pytest.mark.parametrize("text, count", [("", 0), ("one   two", 2), ("café\t東京", 2)])
def test_count(text, count):
    assert run_cli(text) == f"Words: {count}"


def test_custom_label():
    assert run_cli("hello world", "Total") == "Total: 2"
