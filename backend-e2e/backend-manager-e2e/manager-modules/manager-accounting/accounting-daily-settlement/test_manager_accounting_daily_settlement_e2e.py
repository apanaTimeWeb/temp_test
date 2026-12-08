# RESPONSIBILITY: Enterprise black-box API E2E suite for manager accounting-daily-settlement.
from http import HTTPStatus
import pytest
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/accounts/daily-settlements"


class TestManagerAccountingDailySettlementE2E:
    """Enterprise API E2E suite for manager daily cash settlements."""

    def test_invalid_payload_or_tenant_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(f"{ENDPOINT}/Morning/settle", json={"branchId": "bad"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_list_settlements_kpis_and_settle_shift(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        kpis = assert_envelope(requests.get(f"{ENDPOINT}/kpis", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "totalCashCollectedMinor" in kpis["data"]
        if BRANCH_ID:
            settled = assert_envelope(
                requests.post(
                    f"{ENDPOINT}/Morning/settle",
                    json={"branchId": BRANCH_ID, "actualHandoverCashMinor": 0, "managerNotes": "E2E settlement"},
                    headers=build_headers(),
                    timeout=10,
                ),
                HTTPStatus.OK,
            )
            assert settled["data"]["shiftName"] == "Morning"
