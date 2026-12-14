#!/usr/bin/env python3
"""Refresh public Kick follower count for PTGamingSK (unofficial website endpoint)."""
import json
import pathlib
import subprocess
import time
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

url = f"https://kick.com/api/v2/channels/ptgamingsk?_={time.time_ns()}"
result = subprocess.run(
    ["curl", "--fail", "--silent", "--show-error", "--location",
     "--max-time", "25", "--retry", "2", "--header", "Accept: application/json",
     "--header", "Cache-Control: no-cache, no-store, max-age=0",
     "--header", "Pragma: no-cache", "--user-agent", "Mozilla/5.0", url],
    capture_output=True, text=True, timeout=90, check=True,
)
payload = json.loads(result.stdout)
if str(payload.get("slug", "")).lower() != "ptgamingsk":
    raise SystemExit("Unexpected Kick channel; keeping previous statistics.")
followers = payload.get("followers_count")
if isinstance(followers, bool) or not str(followers).isdigit():
    raise SystemExit("Kick follower count unavailable; keeping previous statistics.")
# Website endpoint is unofficial. Missing or unexpected live data means unknown.
livestream = payload.get("livestream")
is_live = None
if "livestream" in payload:
    if livestream is None:
        is_live = False
    elif isinstance(livestream, dict):
        if isinstance(livestream.get("is_live"), bool):
            is_live = livestream["is_live"]
        elif livestream.get("id") and livestream.get("created_at"):
            is_live = True
        elif livestream.get("id") and livestream.get("start_time"):
            is_live = True
target = pathlib.Path("assets/kick-stats.json")
target.parent.mkdir(parents=True, exist_ok=True)
try:
    previous = json.loads(target.read_text(encoding="utf-8"))
    if not isinstance(previous, dict):
        previous = {}
except (OSError, ValueError):
    previous = {}

now = datetime.now(timezone.utc)
local_date = now.astimezone(ZoneInfo("Europe/Bratislava")).date().isoformat()
last_live_at = previous.get("lastLiveAt")
active_stream_date = previous.get("activeStreamDate")
completed_date = previous.get("lastCompletedStreamDate")
# Only a recently observed LIVE followed by confirmed OFFLINE proves completion.
# Unknown states preserve the observation; a stale observation cannot mark a new day.
if not last_live_at and previous.get("isLive") is True:
    last_live_at = previous.get("updatedAt")
    try:
        active_stream_date = datetime.fromisoformat(last_live_at).astimezone(
            ZoneInfo("Europe/Bratislava")).date().isoformat()
    except (TypeError, ValueError):
        last_live_at = active_stream_date = None
try:
    age = (now - datetime.fromisoformat(last_live_at)).total_seconds()
    recent_live = 0 <= age <= 12 * 3600
except (TypeError, ValueError):
    recent_live = False
if is_live is True:
    if not recent_live or not active_stream_date:
        active_stream_date = local_date
    last_live_at = now.isoformat()
elif is_live is False:
    if recent_live and active_stream_date:
        completed_date = active_stream_date
    last_live_at = active_stream_date = None

# Keep completion dates across the week (and across successive streams).
# Preserve existing dates on UNKNOWN/OFFLINE without a preceding LIVE observation.
from datetime import date
def valid_date(value):
    if not isinstance(value, str):
        return False
    try:
        return date.fromisoformat(value).isoformat() == value
    except ValueError:
        return False

old_dates = previous.get("completedStreamDates", [])
if not isinstance(old_dates, list):
    old_dates = []
completed_dates = sorted({value for value in [*old_dates, completed_date]
                          if valid_date(value)})[-120:]

target.write_text(json.dumps({
    "followers": int(followers),
    "isLive": is_live,
    "updatedAt": now.isoformat(),
    "lastLiveAt": last_live_at,
    "activeStreamDate": active_stream_date,
    "lastCompletedStreamDate": completed_date,
    "completedStreamDates": completed_dates,
}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Kick follower count refreshed: {followers}")
