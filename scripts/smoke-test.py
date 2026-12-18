#!/usr/bin/env python3
"""Live end-to-end checks against a running backend (no third-party packages).

  BASE_URL=http://localhost:8081 ADMIN_EMAIL=... ADMIN_PASSWORD=... INVITE_CODE=... scripts/smoke-test.py

Defaults are read from .local/dev.env. Exit code is 0 only if every check passes.
"""
import json, os, sys, time, urllib.request, urllib.error, uuid

def load_env():
    env = {}
    path = os.path.join(os.path.dirname(__file__), "..", ".local", "dev.env")
    if os.path.exists(path):
        for line in open(path):
            if "=" in line and not line.startswith("#"):
                k, v = line.strip().split("=", 1)
                env[k] = v
    return env

E = load_env()
ROOT = os.environ.get("BASE_URL", "http://localhost:8081").rstrip("/")
BASE = ROOT + "/api/v1"
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", E.get("APP_BOOTSTRAP_ADMIN_EMAIL", "admin@rathinam.local"))
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", E.get("APP_BOOTSTRAP_ADMIN_PASSWORD", ""))
INVITE = os.environ.get("INVITE_CODE", E.get("APP_REGISTRATION_INVITE_CODE", ""))

def call(method, path, body=None, token=None, headers=None):
    h = {"Content-Type": "application/json", **(headers or {})}
    if token:
        h["Authorization"] = "Bearer " + token
    data = json.dumps(body).encode() if body is not None else None
    url = (ROOT + path) if path.startswith("/actuator") else (BASE + path)
    req = urllib.request.Request(url, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw or b"{}")
        except ValueError:
            return e.code, {"raw": raw.decode(errors="replace")[:200]}

results = []
def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("PASS  " if cond else "FAIL  ") + name + (f"   [{detail}]" if not cond and detail else ""))

def data(resp):
    return resp[1].get("data")

# A previous run may have used up this address's per-minute budget on purpose (the last checks do).
s0, b0 = call("POST", "/auth/login", {"email": "warmup@example.com", "password": "warmup-1234"})
if s0 == 429 and "this address" in str(b0.get("message", "")):
    print("Waiting 65 s for the per-address rate-limit window to reset...")
    time.sleep(65)

tag = uuid.uuid4().hex[:8]
pw = "Smoke" + tag + "9"

# ---------- anonymous access ----------
s, b = call("GET", "/health"); check("health is public", s == 200)
s, b = call("GET", "/members"); check("anonymous request gets 401 JSON", s == 401 and b.get("success") is False, f"{s} {b}")
s, b = call("GET", "/members", token="not.a.jwt"); check("garbage token gets 401", s == 401, str(s))
s, b = call("GET", "/actuator/metrics"); check("actuator metrics are not public", s in (401, 403), str(s))

# ---------- sign-in ----------
s, b = call("POST", "/auth/login", {"email": ADMIN_EMAIL, "password": "wrong-password-1"}); check("wrong password gets 401", s == 401, str(s))
s, b = call("POST", "/auth/login", {"email": "nobody@nowhere.test", "password": "wrong-password-1"})
check("unknown email gets the same 401 message", s == 401 and b.get("message") == "Invalid email or password", str(b))
s, b = call("POST", "/auth/login", {"email": ADMIN_EMAIL.upper(), "password": ADMIN_PASSWORD}); check("login is case-insensitive on email", s == 200, str(s))
admin = data((s, b))["token"] if s == 200 else None
check("admin token issued", bool(admin))
s, b = call("GET", "/auth/me", token=admin); check("/auth/me returns the admin role", s == 200 and data((s, b))["role"] == "ADMIN", str(b)[:120])

# ---------- registration ----------
NAME = f"Smoke T{tag}"
reg = {"firstName": "Smoke", "lastName": f"T{tag}", "email": f"smoke.{tag}@example.com", "password": pw, "phoneNumber": "+91 98765 43210"}
if INVITE:
    s, b = call("POST", "/auth/register", reg); check("registration without invite code is refused", s == 403, str(s))
    s, b = call("POST", "/auth/register", {**reg, "inviteCode": "wrong-code"}); check("registration with a wrong invite code is refused", s == 403, str(s))
s, b = call("GET", "/auth/registration"); check("registration settings are public", s == 200 and data((s, b)).get("inviteCodeRequired") == bool(INVITE), str(b)[:120])
s, b = call("POST", "/auth/register", {**reg, "inviteCode": INVITE, "password": "short1"}); check("weak password is rejected (400)", s == 400, str(s))
s, b = call("POST", "/auth/register", {**reg, "inviteCode": INVITE, "role": "ADMIN"}); check("registration with the invite code works (201)", s == 201, str(s))
member = data((s, b))["token"] if s == 201 else None
check("a self-registered user is a plain MEMBER even if they ask for ADMIN", s == 201 and data((s, b))["role"] == "MEMBER")
s, b = call("POST", "/auth/register", {**reg, "inviteCode": INVITE}); check("duplicate registration gets 409", s == 409, str(s))

# ---------- authorization ----------
s, b = call("GET", "/members", token=member); members = data((s, b)) or []
others = [m for m in members if m.get("displayName") != NAME]
check("member can list the directory", s == 200 and len(members) >= 2, str(s))
check("other members' email and phone are hidden from a member", all(not m.get("email") and not m.get("phoneNumber") for m in others), str(others[:1]))
mine = next((m for m in members if m.get("displayName") == NAME), {})
check("a member still sees their own contact details", mine.get("email") == reg["email"], str(mine))
admin_member = next((m for m in others if m.get("displayName") == "Club Administrator"), others[0] if others else {})

s, b = call("POST", "/meetings", {"meetingNumber": 9000 + int(time.time()) % 900, "meetingStart": "2027-01-10T18:00:00+05:30", "meetingEnd": "2027-01-10T19:30:00+05:30", "theme": "Smoke", "meetingType": "REGULAR", "location": "Hall"}, token=member)
check("member can not create a meeting (403)", s == 403, str(s))
s, b = call("PATCH", f"/members/{admin_member.get('id')}", {"bio": "hacked"}, token=member); check("member can not edit someone else's profile (403)", s == 403, str(s))
s, b = call("PATCH", f"/members/{mine['id']}", {"bio": "Hello club", "status": "INACTIVE", "email": "stolen@example.com", "joinDate": "2000-01-01"}, token=member)
check("member can edit own bio", s == 200 and data((s, b))["bio"] == "Hello club", str(b)[:150])
check("member can NOT change own status, email or join date", s == 200 and data((s, b))["status"] == "ACTIVE" and data((s, b))["email"] == reg["email"] and data((s, b))["joinDate"] != "2000-01-01", str(b)[:250])
s, b = call("PATCH", f"/members/{mine['id']}", {"profilePictureUrl": "javascript:alert(1)"}, token=member); check("javascript: picture URL is rejected (400)", s == 400, str(s))
s, b = call("POST", f"/members/{admin_member.get('id')}/achievements/evaluate", token=member); check("member can not run achievement evaluation for someone else (403)", s == 403, str(s))
s, b = call("POST", f"/members/{mine['id']}/achievements/evaluate", token=member); check("member can evaluate their own achievements", s == 200, str(s))
s, b = call("GET", f"/members/{admin_member.get('id')}/certificates", token=member); check("member can not read another member's certificates (403)", s == 403, str(s))
s, b = call("GET", f"/analytics/members/{admin_member.get('id')}", token=member); check("member can not read another member's analytics (403)", s == 403, str(s))
s, b = call("POST", f"/ai/meetings/{uuid.uuid4()}/summary", {}, token=member); check("AI summary is officers-only (403 for a member)", s == 403, str(s))
s, b = call("GET", "/accounts", token=member); check("account administration is admin-only (403 for a member)", s == 403, str(s))
s, b = call("GET", "/actuator/metrics", token=member); check("actuator metrics are admin-only (403 for a member)", s == 403, str(s))
s, b = call("GET", "/actuator/metrics", token=admin); check("admin can read actuator metrics", s == 200, str(s))
s, b = call("GET", "/members/not-a-uuid", token=member); check("malformed id gets 400, not 500", s == 400, str(s))
s, b = call("GET", "/meetings?page=0&size=100000", token=member); check("huge page size is clamped, not an error", s == 200, str(s))

# ---------- admin: accounts and roles ----------
s, b = call("GET", "/accounts", token=admin); accts = data((s, b)) or []
check("admin can list accounts", s == 200 and len(accts) >= 2, str(s))
check("password hashes are never returned", "password" not in json.dumps(accts).lower())
mine_acct = next((a for a in accts if a["email"] == reg["email"]), {})
admin_acct = next((a for a in accts if a["email"] == ADMIN_EMAIL.lower()), {})
s, b = call("PATCH", f"/accounts/{admin_acct.get('id')}/role", {"role": "MEMBER"}, token=admin); check("admin can not demote themselves (409)", s == 409, str(s))
s, b = call("PATCH", f"/accounts/{admin_acct.get('id')}/enabled", {"enabled": False}, token=admin); check("admin can not disable themselves (409)", s == 409, str(s))
s, b = call("PATCH", f"/accounts/{mine_acct.get('id')}/role", {"role": "OFFICER"}, token=admin); check("admin can promote a member to OFFICER", s == 200 and data((s, b))["role"] == "OFFICER", str(s))
n = 9000 + int(time.time()) % 900
s, b = call("POST", "/meetings", {"meetingNumber": n, "meetingStart": "2027-01-10T18:00:00+05:30", "meetingEnd": "2027-01-10T19:30:00+05:30", "theme": "Smoke", "meetingType": "REGULAR", "location": "Hall", "meetingUrl": "https://meet.example.com/x"}, token=member)
check("the promoted officer can now create a meeting (role change is immediate)", s == 201, str(s) + str(b)[:150])
s, b = call("POST", "/meetings", {"meetingNumber": n + 1, "meetingStart": "2027-01-10T18:00:00+05:30", "meetingEnd": "2027-01-10T19:30:00+05:30", "theme": "Smoke", "meetingType": "REGULAR", "location": "Hall", "meetingUrl": "javascript:alert(1)"}, token=member)
check("javascript: meeting link is rejected (400)", s == 400, str(s))

# ---------- change password ----------
new_pw = "Changed" + tag + "7"
s, b = call("POST", "/auth/change-password", {"currentPassword": "not-my-password1", "newPassword": new_pw}, token=member); check("change-password with the wrong current password is refused (400)", s == 400, str(s))
s, b = call("POST", "/auth/change-password", {"currentPassword": pw, "newPassword": new_pw}, token=member); check("change-password works", s == 200, str(s))
s, b = call("POST", "/auth/login", {"email": reg["email"], "password": pw}); check("old password no longer works", s == 401, str(s))
s, b = call("POST", "/auth/login", {"email": reg["email"], "password": new_pw}); check("new password works", s == 200, str(s))

# ---------- disable account ----------
s, b = call("PATCH", f"/accounts/{mine_acct['id']}/enabled", {"enabled": False}, token=admin); check("admin can disable an account", s == 200, str(s))
s, b = call("GET", "/auth/me", token=member); check("a disabled account's existing token stops working immediately", s == 401, str(s))
s, b = call("PATCH", f"/accounts/{mine_acct['id']}/enabled", {"enabled": True}, token=admin); check("admin can re-enable it", s == 200, str(s))

# ---------- brute force ----------
victim = f"lock.{tag}@example.com"
codes = [call("POST", "/auth/login", {"email": victim, "password": "wrong-password-" + str(i)})[0] for i in range(7)]
check("repeated failures lock the account (429 after the limit)", 429 in codes and codes[0] == 401, str(codes))
codes = [call("POST", "/auth/login", {"email": f"spoof{i}.{tag}@example.com", "password": "x1x1x1x1x1"}, headers={"X-Forwarded-For": f"10.9.{i}.{i}"})[0] for i in range(40)]
check("rotating X-Forwarded-For does not bypass the per-address limit", 429 in codes, str(sorted(set(codes))))

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
sys.exit(1 if failed else 0)
