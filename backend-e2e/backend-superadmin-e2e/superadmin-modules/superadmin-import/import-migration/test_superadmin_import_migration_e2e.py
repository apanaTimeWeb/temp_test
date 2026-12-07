# RESPONSIBILITY: Black-box API E2E tests for superadmin import-migration (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/import/migration"


class TestSuperadminImportMigrationE2E:
    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_submit_import_batch(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        res = requests.post(ENDPOINT, json={"libraryId": "lib-1", "entityType": "MEMBERS", "rowCount": 100}, headers=headers, timeout=10)
        assert res.status_code in (200, 201)
        assert res.json()["status"] == "VALIDATED"
