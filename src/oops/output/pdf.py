# Copyright 2026 apik (https://apik.cloud).
# License AGPL-3.0-only (https://www.gnu.org/licenses/agpl-3.0.html)
#
# File: pdf.py — src/oops/output/pdf.py

"""Convert a self-contained HTML report to PDF with a local headless browser.

The SPA report renders client-side (d3 charts, tables), so a JS-capable
engine is required: this drives a locally installed Chrome / Chromium / Edge
in headless mode (``--print-to-pdf``). No Python dependency is added.

The browser binary is looked up from the ``OOPS_CHROME`` environment variable
first, then from well-known executable names on ``PATH`` and macOS app paths.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from oops.core.exceptions import OopsError
from oops_engine.compat import Optional

CHROME_ENV = "OOPS_CHROME"

_CHROME_NAMES = (
    "google-chrome",
    "google-chrome-stable",
    "chromium",
    "chromium-browser",
    "microsoft-edge",
    "microsoft-edge-stable",
    "chrome",
    "msedge",
)

_CHROME_APP_PATHS = (
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
)

# Virtual time granted to the page before printing: lets the bundle boot and
# the deferred (setTimeout) d3 charts render.
_VIRTUAL_TIME_BUDGET_MS = 10000


def find_chrome() -> Optional[str]:
    """Return the path of a local Chromium-based browser, or None."""
    override = os.environ.get(CHROME_ENV)
    if override:
        return override
    for name in _CHROME_NAMES:
        found = shutil.which(name)
        if found:
            return found
    for app in _CHROME_APP_PATHS:
        if Path(app).exists():
            return app
    return None


def require_chrome() -> str:
    """Return the local browser path, or raise an actionable OopsError.

    Call it before long-running work so a missing browser fails fast.
    """
    chrome = find_chrome()
    if chrome is None:
        raise OopsError(
            "PDF export needs a local Chrome, Chromium or Edge (none found). "
            f"Install one, set {CHROME_ENV} to its path, or use --format html "
            "and print the page to PDF from the browser."
        )
    return chrome


def html_to_pdf(html: str, dest: Path, timeout: int = 120) -> None:
    """Render ``html`` to a PDF file at ``dest`` using a headless browser.

    Raises:
        OopsError: no browser found, or the conversion failed.
    """
    chrome = require_chrome()

    dest = dest.resolve()
    with tempfile.TemporaryDirectory(prefix="oops-pdf-") as tmp:
        src = Path(tmp) / "report.html"
        src.write_text(html, encoding="utf-8")
        if dest.exists():
            dest.unlink()
        cmd = [
            chrome,
            "--headless=new",
            "--disable-gpu",
            "--no-first-run",
            "--no-default-browser-check",
            # Dedicated profile: never attach to the user's running browser.
            f"--user-data-dir={Path(tmp) / 'profile'}",
            "--no-pdf-header-footer",
            "--print-to-pdf-no-header",  # pre-112 spelling of the flag above
            f"--virtual-time-budget={_VIRTUAL_TIME_BUDGET_MS}",
            f"--print-to-pdf={dest}",
            src.as_uri(),
        ]
        try:
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        except subprocess.TimeoutExpired:
            raise OopsError(f"PDF export timed out after {timeout}s ({chrome}).") from None
        except OSError as exc:
            raise OopsError(f"PDF export failed to start {chrome}: {exc}") from None

    if not dest.exists() or dest.stat().st_size == 0:
        detail = (proc.stderr or proc.stdout or "").strip().splitlines()[-3:]
        raise OopsError(f"PDF export failed (exit {proc.returncode}): {' '.join(detail) or 'no output'}")
