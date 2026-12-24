"""Reads the app's own release switches (src/lib/worlds/release.ts), so the browser checks know which levels should be out."""
import re
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo


def released():
    """The levels that are out today, in Austin time."""
    source = (Path(__file__).resolve().parent.parent / "src/lib/worlds/release.ts").read_text()
    words = source.split("RELEASE: Record")[1].split("};")[0]
    today = datetime.now(ZoneInfo("America/Chicago")).strftime("%Y-%m-%d")
    return {k for k, v in re.findall(r"(\w+): '([^']+)'", words) if v == "on" or (re.fullmatch(r"\d{4}-\d\d-\d\d", v) and v <= today)}
