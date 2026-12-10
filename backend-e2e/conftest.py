# RESPONSIBILITY: Shared E2E pytest lifecycle hooks:
# 1. Pre-run clean reset of isolated *_test database BEFORE tests start (retains data AFTER tests so developers can inspect DB state).
# 2. Automatic self-contained HTML pass/fail report generation in <repoRoot>/reports/.
import os
import subprocess
from pathlib import Path
import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent
E2E_ROOT = Path(__file__).resolve().parent
RESET_SCRIPT = E2E_ROOT / "scripts" / "reset_test_db.mjs"

_LIVE_FLAGS = (
    "E2E_LIVE_PUBLIC_AUTH",
    "E2E_LIVE_ADMIN",
    "E2E_LIVE_MANAGER",
    "E2E_LIVE_SUPERADMIN",
)


def _is_live_mode() -> bool:
    return any(os.getenv(flag) for flag in _LIVE_FLAGS)


def pytest_configure(config):
    # Auto-enable HTML report if pytest-html is installed and caller did not specify --html
    if hasattr(config.option, "htmlpath") and not getattr(config.option, "htmlpath", None):
        reports_dir = REPO_ROOT / "reports"
        reports_dir.mkdir(parents=True, exist_ok=True)
        cwd_name = Path.cwd().name
        report_name = f"{cwd_name}-report.html" if cwd_name.startswith("backend-") else "backend-e2e-report.html"
        config.option.htmlpath = str(reports_dir / report_name)
        config.option.self_contained_html = True


def pytest_sessionstart(session):
    if not _is_live_mode():
        return
    if os.getenv("E2E_SKIP_DB_RESET") == "1":
        return

    env = os.environ.copy()
    env.setdefault("DB_NAME", "library_os_test")
    env.setdefault("TEST_DB_NAME", env["DB_NAME"])

    result = subprocess.run(
        ["node", str(RESET_SCRIPT)],
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        raise pytest.UsageError(
            f"Pre-test DB reset failed:\n{result.stdout}\n{result.stderr}"
        )
