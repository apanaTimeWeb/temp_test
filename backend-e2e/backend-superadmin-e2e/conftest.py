# RESPONSIBILITY: Loopback live-host guard for backend-superadmin-e2e (Rule 43 & Rule 112).
# Prevents ConnectionError when pytest runs in offline CI without a booted Superadmin host.
import os
import pytest


def pytest_runtest_setup(item):
    if "http_contract" in str(item.fspath):
        return
    if not os.getenv("E2E_LIVE_SUPERADMIN"):
        pytest.skip("E2E_LIVE_SUPERADMIN not enabled")
