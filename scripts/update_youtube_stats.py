#!/usr/bin/env python3
"""Publish one canonical YouTube snapshot; prefer WOLF AI's verified API feed."""
import json
import os
import pathlib
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

TARGET = pathlib.Path("assets/youtube-stats.json")
FIELDS = ("subscribers", "views", "videos")
WOLF = "https://raw.githubusercontent.com/ptgamingsk/wolf-community-data/main/status.json"

def read_json(url):
    request = urllib.request.Request(url, headers={
        "User-Agent": "PTGamingSK-Website-Stats/2.0", "Cache-Control": "no-cache"})
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.load(response)

def valid(data):
    if not isinstance(data, dict):
        return False
    if not all(type(data.get(k)) is int and data[k] >= 0 for k in FIELDS):
        return False
    try:
        stamp = datetime.fromisoformat(data["updatedAt"].replace("Z", "+00:00"))
        return stamp.tzinfo is not None and (datetime.now(timezone.utc)-stamp).total_seconds() >= -60
    except (ValueError, KeyError, TypeError, AttributeError):
        return False

def stamp(data):
    return datetime.fromisoformat(data["updatedAt"].replace("Z", "+00:00"))

def select(previous, wolf, fallback):
    # Once WOLF AI is verified, an independent API response cannot replace it.
    # A missing WOLF feed retains the original observation timestamp.
    if valid(wolf):
        if valid(previous) and previous.get("source") == "wolf-ai" and stamp(previous) >= stamp(wolf):
            return previous
        return {**{k: wolf[k] for k in FIELDS}, "updatedAt": stamp(wolf).isoformat(), "source": "wolf-ai"}
    if valid(previous) and previous.get("source") == "wolf-ai":
        return previous
    if valid(fallback) and (not valid(previous) or stamp(fallback) > stamp(previous)):
        return {**fallback, "source": "youtube-api"}
    return previous if valid(previous) else None

def main():
    try:
        previous = json.loads(TARGET.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        previous = None
    wolf = None
    try:
        snapshot = read_json(WOLF + "?t=" + str(time.time_ns()))
        if snapshot.get("version") == 1:
            wolf = snapshot.get("youtubeStats")
    except Exception as exc:
        print("WOLF feed unavailable:", type(exc).__name__)
    fallback = None
    if not valid(wolf) and not (valid(previous) and previous.get("source") == "wolf-ai"):
        key = os.environ.get("YOUTUBE_API_KEY", "").strip()
        if key:
            try:
                query = urllib.parse.urlencode({"part": "statistics,snippet", "forHandle": "@PTGamingSK", "key": key})
                items = read_json("https://www.googleapis.com/youtube/v3/channels?" + query).get("items", [])
                if len(items) != 1 or items[0].get("snippet", {}).get("title", "").lower() != "ptgamingsk":
                    raise ValueError("Unexpected channel")
                stats = items[0]["statistics"]
                if stats.get("hiddenSubscriberCount"):
                    raise ValueError("Hidden subscriber count")
                fallback = {k: int(stats[s]) for k,s in zip(FIELDS, ("subscriberCount", "viewCount", "videoCount"))}
                fallback["updatedAt"] = datetime.now(timezone.utc).isoformat()
            except Exception as exc:
                print("YouTube API unavailable:", type(exc).__name__)
    selected = select(previous, wolf, fallback)
    if selected is None:
        raise SystemExit("No verified YouTube statistics available.")
    if selected == previous:
        print("Retaining last verified YouTube snapshot.")
        return
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(json.dumps(selected, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("YouTube statistics source:", selected["source"])

if __name__ == "__main__":
    main()
