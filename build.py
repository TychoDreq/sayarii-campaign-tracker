"""Builds tracker.js, the single file the website loads, from the files in src/.

Run from the repository folder:  python3 build.py
"""
from pathlib import Path

ROOT = Path(__file__).parent
PARTS = ["src/icons.js", "src/engine.js", "src/popup.js", "src/tracker.js"]

HEADER = """/*!
 * Sayarii Campaign Tracker
 * Map-based campaign record: session routes, encounters and landmarks from a Google Sheet.
 * https://github.com/TychoDreq/sayarii-campaign-tracker
 * Built file: edit the files in src/ and run build.py, not this file.
 */
"""

out = HEADER + "\n".join((ROOT / p).read_text(encoding="utf-8").rstrip() + "\n" for p in PARTS)
(ROOT / "tracker.js").write_text(out, encoding="utf-8")
print("tracker.js written:", len(out), "characters")
