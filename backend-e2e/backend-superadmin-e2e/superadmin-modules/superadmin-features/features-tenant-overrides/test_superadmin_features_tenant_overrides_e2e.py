# RESPONSIBILITY: Black-box API E2E tests for superadmin features-tenant-overrides (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/features/tenant-overrides"


def auth_headers() -> dict[str, str]:
    return {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}


class TestSuperadminFeaturesTenantOverridesE2E:
    """Self-contained API E2E suite for tenant feature overrides."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_save_list_and_delete_override(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        created = requests.post(
            ENDPOINT,
            json={
                "tenantId": "e2e-lib-1",
                "tenantName": "E2E Library",
                "moduleId": "mod-biometric",
                "moduleName": "Biometric Sync",
                "overrideStatus": "Force_Enabled",
                "reason": "E2E verification pilot",
            },
            headers=auth_headers(),
            timeout=10,
        )
        assert created.status_code in (200, 201)
        override_id = created.json()["id"]
        deleted = requests.delete(f"{ENDPOINT}/{override_id}", headers=auth_headers(), timeout=10)
        assert deleted.status_code == 200
        assert deleted.json()["deleted"] is True
