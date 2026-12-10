# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin backup-operations (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/backup/operations"


class TestSuperadminBackupOperationsE2E:
    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_invalid_scope_returns_400(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.post(ENDPOINT, json={"scope": "INVALID_SCOPE"}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
        sch_id = str(uuid4())
        assert requests.patch(f"{ENDPOINT}/schedules/{sch_id}", json={"scope": "PLATFORM_FULL"}, headers=headers, timeout=10).status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        t_res = requests.patch(f"{ENDPOINT}/schedules/{sch_id}/toggle", headers=headers, timeout=10)
        assert t_res.status_code == HTTPStatus.OK and t_res.json()["scheduleId"] == sch_id
