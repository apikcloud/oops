# Copyright 2026 apik (https://apik.cloud).
# License AGPL-3.0-only (https://www.gnu.org/licenses/agpl-3.0.html)
#
# File: test_output_pdf.py — tests/test_output_pdf.py

"""Tests for oops/output/pdf.py and the pdf sink policy."""

from __future__ import annotations

import subprocess
from pathlib import Path
from unittest.mock import patch

import pytest
from click.testing import CliRunner
from oops.core.exceptions import OopsError
from oops.output import pdf
from oops.output.sinks import SINK_POLICIES, SinkPolicy, write_output


@pytest.fixture
def no_browser(monkeypatch):
    """Simulate a machine without any Chromium-based browser."""
    monkeypatch.delenv(pdf.CHROME_ENV, raising=False)
    monkeypatch.setattr(pdf.shutil, "which", lambda _name: None)
    monkeypatch.setattr(pdf, "_CHROME_APP_PATHS", ())


# ---------------------------------------------------------------------------
# find_chrome / require_chrome
# ---------------------------------------------------------------------------


def test_find_chrome_env_override_wins(monkeypatch):
    monkeypatch.setenv(pdf.CHROME_ENV, "/opt/custom/chrome")
    monkeypatch.setattr(pdf.shutil, "which", lambda _name: "/usr/bin/chromium")
    assert pdf.find_chrome() == "/opt/custom/chrome"


def test_find_chrome_from_path(no_browser, monkeypatch):
    monkeypatch.setattr(pdf.shutil, "which", lambda name: "/usr/bin/chromium" if name == "chromium" else None)
    assert pdf.find_chrome() == "/usr/bin/chromium"


def test_find_chrome_none(no_browser):
    assert pdf.find_chrome() is None


def test_require_chrome_raises_actionable_error(no_browser):
    with pytest.raises(OopsError, match="--format html"):
        pdf.require_chrome()


# ---------------------------------------------------------------------------
# html_to_pdf
# ---------------------------------------------------------------------------


def test_html_to_pdf_runs_headless_print(monkeypatch, tmp_path: Path):
    monkeypatch.setenv(pdf.CHROME_ENV, "/fake/chrome")
    dest = tmp_path / "report.pdf"
    seen: dict = {}

    def fake_run(cmd, **_kw):
        seen["cmd"] = cmd
        seen["html"] = Path(cmd[-1].replace("file://", "")).read_text(encoding="utf-8")
        dest.write_bytes(b"%PDF-1.7")
        return subprocess.CompletedProcess(cmd, 0, "", "")

    with patch.object(pdf.subprocess, "run", side_effect=fake_run):
        pdf.html_to_pdf("<html>report</html>", dest)

    cmd = seen["cmd"]
    assert cmd[0] == "/fake/chrome"
    assert f"--print-to-pdf={dest.resolve()}" in cmd
    assert any(a.startswith("--user-data-dir=") for a in cmd)
    assert any(a.startswith("--virtual-time-budget=") for a in cmd)
    assert seen["html"] == "<html>report</html>"
    assert dest.read_bytes().startswith(b"%PDF")


def test_html_to_pdf_failure_reports_stderr(monkeypatch, tmp_path: Path):
    monkeypatch.setenv(pdf.CHROME_ENV, "/fake/chrome")
    failed = subprocess.CompletedProcess([], 1, "", "boom: cannot print")
    with patch.object(pdf.subprocess, "run", return_value=failed), pytest.raises(OopsError, match="boom"):
        pdf.html_to_pdf("<html></html>", tmp_path / "out.pdf")


def test_html_to_pdf_timeout(monkeypatch, tmp_path: Path):
    monkeypatch.setenv(pdf.CHROME_ENV, "/fake/chrome")
    timeout = subprocess.TimeoutExpired(cmd="chrome", timeout=1)
    with patch.object(pdf.subprocess, "run", side_effect=timeout), pytest.raises(OopsError, match="timed out"):
        pdf.html_to_pdf("<html></html>", tmp_path / "out.pdf", timeout=1)


# ---------------------------------------------------------------------------
# Sink policy
# ---------------------------------------------------------------------------


def test_pdf_policy_uses_converter():
    policy = SINK_POLICIES["pdf"]
    assert policy.suffix == ".pdf"
    assert policy.converter is pdf.html_to_pdf


def test_write_output_with_converter_to_explicit_path(monkeypatch, tmp_path: Path):
    calls = []
    monkeypatch.setitem(
        SINK_POLICIES,
        "pdf",
        SinkPolicy(default="tempfile", suffix=".pdf", converter=lambda c, p: calls.append((c, p))),
    )
    dest = tmp_path / "out.pdf"
    assert write_output("<html/>", "pdf", dest) == dest
    assert calls == [("<html/>", dest)]


# ---------------------------------------------------------------------------
# addons analyze --format pdf
# ---------------------------------------------------------------------------


def test_analyze_pdf_fails_fast_without_browser(no_browser, tmp_path: Path):
    from oops.commands.addons.analyze import main

    with patch("oops.commands.addons.analyze.require_repository") as repo:
        result = CliRunner().invoke(main, ["--format", "pdf", str(tmp_path)])
    assert result.exit_code == 1
    assert "PDF export needs" in result.output
    repo.assert_not_called()
