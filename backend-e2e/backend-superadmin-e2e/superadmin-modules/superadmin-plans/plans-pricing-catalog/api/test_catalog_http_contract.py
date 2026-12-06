# Live API acceptance candidate; never targets remote or unapproved production hosts.
import json
import os
from urllib.parse import urlsplit
from uuid import UUID, uuid4

import httpx
import pytest

ROUTE = "/api/v1/superadmin/plans/catalog"


@pytest.fixture
def client():
    url = os.environ.get("PLANS_E2E_BASE_URL")
    if not url:
        pytest.skip("Explicit disposable Plans host not configured")
    parsed = urlsplit(url)
    if parsed.scheme != "http" or parsed.hostname != "127.0.0.1" or parsed.username or parsed.password or not parsed.port or parsed.path not in ("", "/") or parsed.query or parsed.fragment:
        pytest.fail("Only explicit loopback HTTP host permitted")
    with httpx.Client(base_url=url, timeout=15.0, follow_redirects=False, trust_env=False) as result:
        yield result


def token(name):
    value = os.environ.get(name)
    if not value:
        pytest.skip("Required fixture identity not supplied")
    return {"Authorization": "Bearer " + value}


def envelope(response, status):
    assert response.status_code == status
    body = response.json()
    assert body["success"] == (200 <= status < 300)
    assert body["statusCode"] == status
    assert isinstance(body["message"], str)
    UUID(body["requestId"])
    assert response.headers["x-request-id"] == body["requestId"]
    assert response.headers["cache-control"] == "no-store"
    if status >= 400:
        assert body["data"] is None
        assert isinstance(body["errorCode"], str)
        assert isinstance(body["error"], str)
    return body


def test_requires_authentication(client):
    envelope(client.get(ROUTE), 401)


def test_duplicate_authorization_is_rejected_before_auth(client):
    envelope(client.get(ROUTE, headers=[("Authorization", "Bearer a.b.c"), ("Authorization", "Bearer d.e.f")]), 400)


def test_authoritative_permissions(client):
    envelope(client.get(ROUTE, headers=token("PLANS_E2E_DENIED_TOKEN")), 403)


def test_read_pagination_and_detail(client):
    auth = token("PLANS_E2E_READ_TOKEN")
    page = envelope(client.get(ROUTE, headers=auth, params={"page": 1, "limit": 1}), 200)
    meta = page["meta"]
    assert meta["page"] == 1 and meta["limit"] == 1
    assert meta["totalPages"] == (meta["total"] + 0) // 1
    assert meta["hasNextPage"] == (meta["totalPages"] > 1)
    assert meta["hasPrevPage"] is False
    assert len(page["data"]) == min(1, meta["total"])
    if page["data"]:
        row = page["data"][0]
        detail = client.get(ROUTE + "/" + row["id"], headers=auth)
        stored = envelope(detail, 200)["data"]
        assert stored["id"] == row["id"]
        assert detail.headers["etag"] == '"' + str(stored["revision"]) + '"'
    envelope(client.get(ROUTE, headers=auth, params={"limit": 101}), 400)


def test_write_replay_and_stale_revision(client):
    if os.environ.get("PLANS_E2E_ALLOW_DISPOSABLE_WRITES") != "YES_I_CONFIGURED_A_DISPOSABLE_DATABASE":
        pytest.skip("Mutations require explicit disposable database confirmation")
    auth = token("PLANS_E2E_WRITE_TOKEN")
    raw = os.environ.get("PLANS_E2E_CATALOG_DRAFT_JSON")
    if not raw:
        pytest.skip("Approved fixture draft not supplied")
    draft = json.loads(raw)
    assert isinstance(draft, dict)
    draft["name"] = "E2E_" + uuid4().hex.upper()
    key = str(uuid4())
    headers = {**auth, "Idempotency-Key": key}
    first = client.post(ROUTE, headers=headers, json=draft)
    original = envelope(first, 201)
    replay = client.post(ROUTE, headers=headers, json=draft)
    assert envelope(replay, 201) == original
    assert replay.headers["x-cache"] == "IDEMPOTENCY_HIT"
    altered = {**draft, "name": "E2E_" + uuid4().hex.upper()}
    mismatch = envelope(client.post(ROUTE, headers=headers, json=altered), 409)
    assert mismatch["errorCode"] == "IDEMPOTENCY.KEY.PAYLOAD_MISMATCH"
    row = original["data"]
    assert row["revision"] == 0
    # Use a metadata-only replacement; no redemption, quota or billing changes.
    replacement = {**draft, "name": "E2E_UPDATED_" + uuid4().hex.upper()}
    replace_headers = {**auth, "Idempotency-Key": str(uuid4()), "If-Match": '"0"'}
    resource = ROUTE + "/" + row["id"]
    updated = envelope(client.put(resource, headers=replace_headers, json=replacement), 200)
    assert updated["data"]["revision"] == 1
    again = client.put(resource, headers=replace_headers, json=replacement)
    assert envelope(again, 200) == updated
    assert again.headers["x-cache"] == "IDEMPOTENCY_HIT"
    envelope(client.put(resource, headers={**replace_headers, "Idempotency-Key": str(uuid4())}, json=replacement), 409)
