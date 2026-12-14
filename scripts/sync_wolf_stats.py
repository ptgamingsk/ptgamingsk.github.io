#!/usr/bin/env python3
"""Mirror canonical WOLF AI YouTube and Kick snapshots without independent API polling."""
import json
import pathlib
import sys
import time
import urllib.request
from datetime import datetime, timezone, date

URL = "https://raw.githubusercontent.com/ptgamingsk/wolf-community-data/main/status.json"

def stamp(value):
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if dt.tzinfo is not None and (dt-datetime.now(timezone.utc)).total_seconds() <= 60:
            return dt
    except (ValueError, TypeError, AttributeError):
        pass
    return None

def valid_date(value):
    try:
        return isinstance(value, str) and date.fromisoformat(value).isoformat() == value
    except ValueError:
        return False

def select_kick(previous, snapshot):
    if not isinstance(snapshot, dict) or snapshot.get("version") != 1:
        return previous
    k = snapshot.get("kickStats")
    if not isinstance(k, dict) or type(k.get("followers")) is not int or k["followers"] < 0:
        return previous
    observed = stamp(k.get("updatedAt"))
    if observed is None:
        return previous
    old_observed = stamp(previous.get("updatedAt"))
    if old_observed and old_observed > observed:
        return previous
    live = (snapshot.get("live") or {}).get("Kick")
    live_at = stamp((snapshot.get("liveCheckedAt") or {}).get("Kick"))
    known = type(live) is bool and live_at is not None
    old_live_at = stamp(previous.get("liveCheckedAt"))
    if old_live_at and (not known or old_live_at > live_at):
        live_at = old_live_at
        live = previous.get("isLive")
        known = type(live) is bool
        active = previous.get("activeStreamDate")
    else:
        active = snapshot.get("kickActiveStreamDate")
    old_dates = previous.get("completedStreamDates", [])
    new_dates = snapshot.get("completedStreamDates", [])
    dates = sorted({v for v in [*(old_dates if isinstance(old_dates,list) else []),
                                *(new_dates if isinstance(new_dates,list) else []),
                                previous.get("lastCompletedStreamDate")] if valid_date(v)})[-120:]
    return {"followers": k["followers"], "isLive": live if known else None,
            "updatedAt": observed.isoformat(),
            "liveCheckedAt": live_at.isoformat() if known else None,
            "lastLiveAt": live_at.isoformat() if known and live else None,
            "activeStreamDate": active if known and live and valid_date(active) else None,
            "lastCompletedStreamDate": dates[-1] if dates else None,
            "completedStreamDates": dates, "source": "wolf-ai"}

def select_youtube(previous, snapshot):
    if not isinstance(snapshot, dict) or snapshot.get("version") != 1:
        return previous
    yt = snapshot.get("youtubeStats")
    fields = ("subscribers", "views", "videos")
    if not isinstance(yt, dict) or not all(type(yt.get(k)) is int and yt[k]>=0 for k in fields):
        return previous
    observed = stamp(yt.get("updatedAt"))
    if observed is None:
        return previous
    old_observed = stamp(previous.get("updatedAt"))
    if previous.get("source") == "wolf-ai" and old_observed and old_observed >= observed:
        return previous
    return {**{k: yt[k] for k in fields}, "updatedAt": observed.isoformat(), "source": "wolf-ai"}

def main():
    if len(sys.argv) != 2 or sys.argv[1] not in ("youtube", "kick"):
        raise SystemExit("Usage: sync_wolf_stats.py youtube|kick")
    kind = sys.argv[1]
    target = pathlib.Path("assets") / (kind + "-stats.json")
    select = select_youtube if kind == "youtube" else select_kick
    try:
        previous = json.loads(target.read_text(encoding="utf-8"))
        if not isinstance(previous, dict):
            previous = {}
    except (OSError, ValueError):
        previous = {}
    try:
        req = urllib.request.Request(URL+"?t="+str(time.time_ns()), headers={"User-Agent":"WOLF-Stats-Mirror/2.0","Cache-Control":"no-cache"})
        with urllib.request.urlopen(req, timeout=20) as res:
            snapshot = json.load(res)
        selected = select(previous, snapshot)
    except Exception as exc:
        print("WOLF feed unavailable:", type(exc).__name__)
        selected = previous
    if not selected:
        raise SystemExit("No verified WOLF statistics.")
    if selected == previous:
        print("Retaining last verified WOLF snapshot.")
        return
    target.write_text(json.dumps(selected, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(kind + " statistics mirrored from WOLF AI.")

if __name__ == "__main__":
    main()
