# RESPONSIBILITY: Black-box API E2E tests for superadmin settings-library-configuration (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/settings/library-configuration"


class TestSuperadminSettingsLibraryConfigurationE2E:
    """Self-contained API E2E suite for library configuration defaults."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_get_library_configuration_defaults(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        res = requests.get(ENDPOINT, headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert res.status_code == 200
        assert "gracePeriod" in res.json()
