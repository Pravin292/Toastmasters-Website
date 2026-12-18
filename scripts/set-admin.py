#!/usr/bin/env python3
"""Make YOUR account the club administrator on the local development database.

  scripts/set-admin.py

It asks for your email and a password (typed hidden; it is never printed, logged or stored in a file). The password is
hashed with bcrypt, the same way the app does it, so you can sign in straight away.

  - If an administrator account already exists, it is renamed to your email and given your password, so you are the
    only administrator.
  - If an account with your email already exists (for example you registered yourself), that account becomes the
    administrator instead.
  - Later, you can make other people administrators from the Officer Portal (Accounts and roles).

Needs the local database from scripts/dev-db.sh to be running. For automation only, NEW_ADMIN_EMAIL and
NEW_ADMIN_PASSWORD can be set instead of being asked.
"""
import getpass
import os
import re
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


def load_env():
    env = {}
    path = os.path.join(ROOT, ".local", "dev.env")
    if not os.path.exists(path):
        sys.exit("No .local/dev.env yet. Run scripts/dev-db.sh start first.")
    for line in open(path):
        if "=" in line and not line.startswith("#"):
            k, v = line.rstrip("\n").split("=", 1)
            env[k] = v
    return env


def lit(value):
    """A safely quoted SQL string literal."""
    return "'" + value.replace("'", "''") + "'"


def ask_email():
    email = os.environ.get("NEW_ADMIN_EMAIL") or input("Your email address: ").strip()
    email = email.lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email) or len(email) > 255:
        sys.exit("That does not look like an email address.")
    return email


def ask_password():
    if os.environ.get("NEW_ADMIN_PASSWORD"):
        pw = os.environ["NEW_ADMIN_PASSWORD"]
    else:
        pw = getpass.getpass("Choose a password (10+ characters, letters and numbers): ")
        if pw != getpass.getpass("Type it again: "):
            sys.exit("The two passwords did not match. Nothing was changed.")
    if not (10 <= len(pw) <= 72 and re.search(r"[A-Za-z]", pw) and re.search(r"[0-9]", pw)):
        sys.exit("The password must be 10 to 72 characters and contain both letters and numbers. Nothing was changed.")
    return pw


def main():
    if not sys.stdin.isatty() and not (os.environ.get("NEW_ADMIN_EMAIL") and os.environ.get("NEW_ADMIN_PASSWORD")):
        sys.exit(
            "This script asks you to type your email and a hidden password, so it must run in a real terminal window.\n"
            "Open the Terminal app, then run:\n\n"
            "  cd ~/Desktop/Projects/Toastmasters-Website && python3 scripts/set-admin.py\n"
        )
    env = load_env()
    email = ask_email()
    pw = ask_password()
    name = (os.environ.get("NEW_ADMIN_NAME") or (input("Your name (shown to members) [Club Administrator]: ").strip() if sys.stdin.isatty() else "")) or "Club Administrator"
    parts = name.split(None, 1)
    first, last = parts[0], (parts[1] if len(parts) > 1 else "Admin")

    url = env["SPRING_DATASOURCE_URL"].replace("jdbc:postgresql://", "")
    hostport, dbname = url.split("/", 1)
    host, port = hostport.split(":")
    sql = f"""
\\set ON_ERROR_STOP on
CREATE EXTENSION IF NOT EXISTS pgcrypto;
BEGIN;
-- the account that will be the administrator: an existing one with this email, otherwise the oldest administrator
CREATE TEMP TABLE target AS
  SELECT id FROM accounts WHERE email = {lit(email)}
  UNION ALL
  (SELECT id FROM accounts WHERE role = 'ADMIN' ORDER BY created_at LIMIT 1)
  LIMIT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM target) THEN
    RAISE EXCEPTION 'No administrator account exists yet. Start the app once (scripts/dev.sh) so it creates one, then run this again.';
  END IF;
END $$;
UPDATE accounts
   SET email = {lit(email)}, password_hash = crypt({lit(pw)}, gen_salt('bf', 10)), role = 'ADMIN', is_enabled = true, updated_at = now()
 WHERE id = (SELECT id FROM target);
UPDATE members
   SET email = {lit(email)}, first_name = {lit(first)}, last_name = {lit(last)}, display_name = {lit(name)}, updated_at = now()
 WHERE account_id = (SELECT id FROM target);
COMMIT;
SELECT 'Administrators now:' AS info;
SELECT email, is_enabled FROM accounts WHERE role = 'ADMIN' ORDER BY created_at;
"""
    result = subprocess.run(
        ["psql", "-h", host, "-p", port, "-U", env["SPRING_DATASOURCE_USERNAME"], "-d", dbname, "-v", "ON_ERROR_STOP=1", "-q", "-A", "-t"],
        input=sql, text=True, capture_output=True,
        env={**os.environ, "PGPASSWORD": env["SPRING_DATASOURCE_PASSWORD"]},
    )
    if result.returncode != 0:
        msg = result.stderr.strip().splitlines()
        sys.exit("Could not update the database: " + (msg[-1] if msg else "unknown error") + "\nNothing was changed.")
    print("\nDone. You are now the administrator.")
    admins = [l.split("|")[0] for l in result.stdout.splitlines() if "@" in l]
    print("Administrators:", ", ".join(admins))
    print(f"\nSign in at the app with {email} and the password you just chose.")
    print("Other administrators, if any, are listed above; you can change roles under Officer Portal > Accounts and roles.")


if __name__ == "__main__":
    main()
