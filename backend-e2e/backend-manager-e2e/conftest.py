# RESPONSIBILITY: Loopback live-host guard for backend-manager-e2e (Rule 43 & Rule 112).
# Prevents ConnectionError when pytest runs in offline CI without a booted Manager host.
import os
import pytest


def pytest_runtest_setup(item):
    if "http_contract" in str(item.fspath):
        return
    if not os.getenv("E2E_LIVE_MANAGER"):
        pytest.skip("E2E_LIVE_MANAGER not enabled")
