# RESPONSIBILITY: Enterprise black-box API E2E suite for manager accounting-expenses.
from http import HTTPStatus
from uuid import uuid4
import pytest
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/accounts/expenses"


class TestManagerAccountingExpensesE2E:
    """Enterprise API E2E suite for manager branch expenses."""

    def test_invalid_expense_400_and_missing_delete_404(self):
        require_live()
        assert_envelope(requests.post(ENDPOINT, json={"branchId": "bad", "amountMinor": -5}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.delete(f"{ENDPOINT}/{uuid4()}", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_create_list_export_and_delete_expense(self):
        require_live()
        if not BRANCH_ID:
            pytest.skip("MANAGER_E2E_BRANCH_ID not configured")
        created = assert_envelope(
            requests.post(
                ENDPOINT,
                json={
                    "branchId": BRANCH_ID,
                    "categoryName": "Stationery",
                    "description": "Printer paper & toner",
                    "amountMinor": 75000,
                    "mode": "CASH",
                },
                headers=build_headers(),
                timeout=10,
            ),
            HTTPStatus.CREATED,
        )
        exp_id = created["data"]["id"]
        assert created["data"]["status"] == "PENDING"
        csv_body = assert_envelope(requests.get(f"{ENDPOINT}/export-csv", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "Date,Category,Description" in csv_body["data"]["csv"]
        deleted = assert_envelope(requests.delete(f"{ENDPOINT}/{exp_id}", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert deleted["data"]["deleted"] is True
