# RESPONSIBILITY: Loopback live-host guard for backend-admin-e2e (Rule 43 & Rule 112).
# Prevents ConnectionError when pytest runs in offline CI without a booted Admin host.
import os
import pytest


def pytest_runtest_setup(item):
    if "http_contract" in str(item.fspath):
        return
    if not os.getenv("E2E_LIVE_ADMIN"):
        pytest.skip("E2E_LIVE_ADMIN not enabled")
