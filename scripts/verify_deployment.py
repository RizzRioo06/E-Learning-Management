#!/usr/bin/env python3
"""Read-only checks for a freshly seeded portfolio deployment (Python stdlib only)."""
import argparse
import json
import os
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen


def origin(value):
    parsed = urlsplit(value)
    if (parsed.scheme not in ("http", "https") or not parsed.netloc or parsed.username or parsed.password
            or parsed.query or parsed.fragment or parsed.path not in ("", "/")):
        raise argparse.ArgumentTypeError("Supply an HTTP(S) origin such as https://demo-api.up.railway.app, without /api.")
    return value.rstrip("/")


def fetch(url, method="GET", payload=None, token=None, headers=None):
    request_headers = dict(headers or {})
    if payload is not None:
        request_headers["Content-Type"] = "application/json"
    if token:
        request_headers["Authorization"] = "Bearer " + token
    request = Request(url, data=json.dumps(payload).encode() if payload is not None else None,
                      method=method, headers=request_headers)
    try:
        response = urlopen(request, timeout=25)
    except HTTPError as error:
        response = error
    with response:
        text = response.read().decode("utf-8", errors="replace")
        try:
            body = json.loads(text)
        except ValueError:
            body = text
        return response.status, response.headers, body


def require_status(result, expected, description):
    if result[0] != expected:
        raise RuntimeError(f"{description}: expected HTTP {expected}, received {result[0]}.")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--frontend", required=True, type=origin)
    parser.add_argument("--backend", required=True, type=origin)
    args = parser.parse_args()
    api = args.backend + "/api"
    password = os.environ.get("DEMO_ACCOUNT_PASSWORD", "LearnHubDemo123!")

    require_status(fetch(args.backend + "/health"), 200, "Backend readiness")
    result = require_status(fetch(args.frontend), 200, "Frontend HTML")
    html = result[2]
    if not isinstance(html, str) or 'id="root"' not in html:
        raise RuntimeError("Frontend did not serve the React HTML shell.")
    queue = [urljoin(args.frontend, path) for path in re.findall(r'(?:src|href)="(/assets/[^\"]+)"', html)]
    if not queue:
        raise RuntimeError("No production frontend assets were found. Build and deploy the frontend Dockerfile.")
    seen = set()
    javascript = []
    while queue:
        url = queue.pop()
        if url in seen:
            continue
        seen.add(url)
        result = require_status(fetch(url), 200, "Frontend asset " + urlsplit(url).path)
        if "text/html" in result[1].get("Content-Type", ""):
            raise RuntimeError("A missing frontend asset was served as HTML: " + urlsplit(url).path)
        if urlsplit(url).path.endswith(".js"):
            javascript.append(result[2])
            imports = re.findall(r'''(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+\.js)['"]''', result[2])
            for name in imports:
                child = urljoin(url, name)
                if child.startswith(args.frontend + "/assets/"):
                    queue.append(child)
    if not any(api in source for source in javascript):
        raise RuntimeError("Frontend bundle does not contain the expected API URL. Set VITE_API_BASE_URL=" + api + " and rebuild.")
    if any("learnhub-backend-882950565528.us-central1.run.app" in source for source in javascript):
        raise RuntimeError("Frontend still contains the old Cloud Run media host. Deploy the prepared commit.")
    for path in ("/admin/login", "/instructor/signin", "/student/signin"):
        require_status(fetch(args.frontend + path), 200, "Direct frontend route " + path)
    print(f"PASS: frontend HTML, {len(seen)} bundled assets, login routes, and compiled API URL.")

    preflight = require_status(fetch(api + "/courses", "OPTIONS", headers={
        "Origin": args.frontend, "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "Authorization"
    }), 200, "Frontend CORS preflight")
    if preflight[1].get("Access-Control-Allow-Origin") != args.frontend:
        raise RuntimeError("Backend CORS did not allow the frontend origin.")
    untrusted = fetch(api + "/courses", "OPTIONS", headers={
        "Origin": "https://not-your-demo.invalid", "Access-Control-Request-Method": "GET"
    })
    if untrusted[1].get("Access-Control-Allow-Origin") in ("*", "https://not-your-demo.invalid"):
        raise RuntimeError("Backend CORS unexpectedly allowed an unrelated origin.")
    print("PASS: configured frontend CORS and rejection of an unrelated origin.")

    tokens = {}
    accounts = {}
    for role, local in (("admin", "admin"), ("instructor", "teacher"), ("student", "student")):
        path = "/admins/auth/login" if role == "admin" else "/auth/" + role + "/login"
        result = require_status(fetch(api + path, "POST", {
            "email": local + "@demo.learnhub.test", "password": password
        }), 200, role + " demo login")
        if not isinstance(result[2], dict) or not result[2].get("token"):
            raise RuntimeError("Missing authentication token for " + role)
        tokens[role] = result[2]["token"]
        accounts[role] = result[2][role]
    require_status(fetch(api + "/admins", token=tokens["admin"]), 200, "Admin management access")
    require_status(fetch(api + "/analytics/admin", token=tokens["admin"]), 200, "Admin analytics")
    teacher_id = accounts["instructor"]["instructorId"]
    require_status(fetch(api + "/analytics/instructor/" + str(teacher_id), token=tokens["instructor"]), 200, "Teacher analytics")
    student_id = accounts["student"]["studentId"]
    for path in ("/enrollments/student/", "/certificates/student/", "/badges/student/"):
        require_status(fetch(api + path + str(student_id), token=tokens["student"]), 200, "Student records " + path)
    require_status(fetch(api + "/admins", token=tokens["student"]), 403, "Student restriction")
    require_status(fetch(api + "/admins"), 401, "Anonymous restriction")
    require_status(fetch(api + "/courses"), 200, "Public course catalog")
    print("PASS: all three demo logins, admin/teacher analytics, student records, and role boundaries.")
    print("Deployment checks passed. No records were created, deleted, or reset.")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, URLError, KeyError, TypeError, ValueError) as error:
        print("FAIL:", error, file=sys.stderr)
        sys.exit(1)
