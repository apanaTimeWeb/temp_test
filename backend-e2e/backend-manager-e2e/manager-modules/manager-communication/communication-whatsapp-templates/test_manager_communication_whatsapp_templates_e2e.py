# RESPONSIBILITY: Enterprise black-box API E2E suite for manager communication-whatsapp-templates.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/communication/whatsapp-templates"


class TestManagerCommunicationWhatsappTemplatesE2E:
    """Enterprise API E2E suite for manager WhatsApp templates & preview."""

    def test_invalid_tenant_400_and_missing_template_404(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}/preview", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_whatsapp_templates(self):
        require_live()
        body = assert_envelope(requests.get(ENDPOINT, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
