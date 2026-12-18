#!/usr/bin/env python3
"""Fills a fresh local database with demo members, meetings, roles and attendance through the real REST API.

  scripts/seed-demo.py            (reads .local/dev.env; BASE_URL defaults to http://localhost:8081)

Safe to run twice: it does nothing if meetings already exist. Demo members have profiles only (no sign-in).
"""
import json, os, sys, urllib.request, urllib.error
from datetime import date, datetime, timedelta, timezone

def load_env():
    env, path = {}, os.path.join(os.path.dirname(__file__), "..", ".local", "dev.env")
    if os.path.exists(path):
        for line in open(path):
            if "=" in line and not line.startswith("#"):
                k, v = line.strip().split("=", 1); env[k] = v
    return env

E = load_env()
ROOT = os.environ.get("BASE_URL", "http://localhost:8081").rstrip("/")
BASE = ROOT + "/api/v1"
EMAIL = os.environ.get("ADMIN_EMAIL", E.get("APP_BOOTSTRAP_ADMIN_EMAIL", "admin@rathinam.local"))
PASSWORD = os.environ.get("ADMIN_PASSWORD", E.get("APP_BOOTSTRAP_ADMIN_PASSWORD", ""))

def call(method, path, body=None, token=None):
    h = {"Content-Type": "application/json"}
    if token: h["Authorization"] = "Bearer " + token
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode() if body is not None else None, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=30) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except ValueError: return e.code, {}

s, b = call("POST", "/auth/login", {"email": EMAIL, "password": PASSWORD})
if s != 200: sys.exit(f"Could not sign in as {EMAIL}: {s} {b.get('message')}")
tok = b["data"]["token"]

s, b = call("GET", "/meetings?page=0&size=1", token=tok)
if s == 200 and b["data"]["totalElements"] > 0:
    print("Meetings already exist, nothing to seed."); sys.exit(0)

PEOPLE = [("Aarav", "Nair"), ("Diya", "Menon"), ("Karthik", "Subramanian"), ("Meera", "Iyer"),
          ("Rohan", "Pillai"), ("Sneha", "Krishnan"), ("Vikram", "Rao"), ("Anjali", "Varma")]
members = []
for i, (f, l) in enumerate(PEOPLE):
    s, b = call("POST", "/members", {"firstName": f, "lastName": l, "email": f"{f}.{l}@demo.rathinam.example".lower(),
                "joinDate": str(date.today() - timedelta(days=400 - i * 37)), "bio": "Demo member"}, token=tok)
    if s == 201: members.append(b["data"])
print(f"Created {len(members)} demo members")
s, b = call("GET", "/members", token=tok)
everyone = b["data"]

s, b = call("GET", "/roles", token=tok)
roles = {r["name"]: r["id"] for r in b["data"] if r.get("active", True)}
assign = ["Toastmaster of the Day", "Speaker", "Speech Evaluator", "Timer", "Grammarian", "Ah-Counter", "Table Topics Master", "General Evaluator"]

today = datetime.now(timezone.utc).replace(hour=12, minute=30, second=0, microsecond=0)
themes = ["The Power of Storytelling", "Leading with Listening", "Ideas Worth Sharing", "Speak Up, Stand Out"]
for n in range(4):
    past = n < 3
    start = today - timedelta(days=7 * (3 - n)) if past else today + timedelta(days=7)
    s, b = call("POST", "/meetings", {"meetingNumber": 101 + n, "meetingStart": start.isoformat(), "meetingEnd": (start + timedelta(hours=1, minutes=30)).isoformat(),
                "theme": themes[n], "meetingType": "REGULAR", "location": "Rathinam College, Seminar Hall"}, token=tok)
    if s != 201: print("meeting failed", s, b); continue
    mid = b["data"]["id"]
    if not past: continue
    for j, name in enumerate(assign):
        m = everyone[(j + n * 3) % len(everyone)]
        call("POST", f"/meetings/{mid}/roles", {"roleDefinitionId": roles.get(name), "memberId": m["id"]}, token=tok)
    for j, m in enumerate(everyone):
        call("POST", f"/meetings/{mid}/attendance", {"memberId": m["id"], "status": "ABSENT" if (j + n) % 5 == 0 else "PRESENT", "checkInTime": start.isoformat()}, token=tok)
    call("POST", f"/meetings/{mid}/start", token=tok)
    s, b = call("POST", f"/meetings/{mid}/complete", token=tok)
    print(f"Meeting {101 + n}: {'completed' if s == 200 else 'complete failed ' + str(s) + ' ' + str(b.get('message'))}")
s, b = call("GET", "/points/leaderboard", token=tok)
print("Leaderboard entries:", len(b.get("data") or []))
print("Done.")
