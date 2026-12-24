// RESPONSIBILITY: Wire Action, New Subscription, and History modals for subscriptions_overview.
'use client';

import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import type {
  SubscriptionLibraryCatalogItem,
  SubscriptionPlanCatalogItem,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewQueries';
import type {
  BulkWhatsappDispatchRequestDto,
  BulkWhatsappDispatchResponseDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import SuperadminSubscriptionsOverviewActionModal from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewActionModal';
import SuperadminSubscriptionsOverviewBulkWhatsAppModal from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewBulkWhatsAppModal';
import SuperadminSubscriptionsOverviewNewModal from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewNewModal';
import SuperadminSubscriptionsOverviewHistoryModal from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewHistoryModal';

export interface SuperadminSubscriptionsOverviewModalsProps {
  selectedSub: SuperadminSubscriptionRecord | null;
  isActionModalOpen: boolean;
  onCloseActionModal: () => void;
  onSaveAction: (updated: SuperadminSubscriptionRecord, reason?: string) => void;
  isUpdating?: boolean;
  isNewModalOpen: boolean;
  onCloseNewModal: () => void;
  onCreateSubscription: (newSub: SuperadminSubscriptionRecord) => void;
  isCreating?: boolean;
  planCatalog?: SubscriptionPlanCatalogItem[];
  plansLoading?: boolean;
  plansError?: boolean;
  libraryCatalog?: SubscriptionLibraryCatalogItem[];
  librariesLoading?: boolean;
  librariesError?: boolean;
  isHistoryModalOpen: boolean;
  onCloseHistoryModal: () => void;
  isBulkWhatsAppOpen: boolean;
  onCloseBulkWhatsApp: () => void;
  subscribers: readonly SuperadminSubscriptionRecord[];
  onDispatchWhatsappBatch: (payload: BulkWhatsappDispatchRequestDto) => Promise<BulkWhatsappDispatchResponseDto>;
  isDispatchingWhatsapp?: boolean;
}

export default function SuperadminSubscriptionsOverviewModals({
  selectedSub,
  isActionModalOpen,
  onCloseActionModal,
  onSaveAction,
  isUpdating = false,
  isNewModalOpen,
  onCloseNewModal,
  onCreateSubscription,
  isCreating = false,
  planCatalog = [],
  plansLoading = false,
  plansError = false,
  libraryCatalog = [],
  librariesLoading = false,
  librariesError = false,
  isHistoryModalOpen,
  onCloseHistoryModal,
  isBulkWhatsAppOpen,
  onCloseBulkWhatsApp,
  subscribers,
  onDispatchWhatsappBatch,
  isDispatchingWhatsapp = false,
}: SuperadminSubscriptionsOverviewModalsProps) {
  return (
    <>
      <SuperadminSubscriptionsOverviewActionModal
        subscription={selectedSub}
        isOpen={isActionModalOpen}
        onClose={onCloseActionModal}
        onSave={onSaveAction}
        isSaving={isUpdating}
        planCatalog={planCatalog}
      />
      <SuperadminSubscriptionsOverviewNewModal
        isOpen={isNewModalOpen}
        onClose={onCloseNewModal}
        onCreate={onCreateSubscription}
        isCreating={isCreating}
        planCatalog={planCatalog}
        plansLoading={plansLoading}
        plansError={plansError}
        libraryCatalog={libraryCatalog}
        librariesLoading={librariesLoading}
        librariesError={librariesError}
      />
      <SuperadminSubscriptionsOverviewHistoryModal
        subscription={selectedSub}
        isOpen={isHistoryModalOpen}
        onClose={onCloseHistoryModal}
      />
      <SuperadminSubscriptionsOverviewBulkWhatsAppModal
        isOpen={isBulkWhatsAppOpen}
        onClose={onCloseBulkWhatsApp}
        subscribers={subscribers}
        onDispatchBatch={onDispatchWhatsappBatch}
        isDispatching={isDispatchingWhatsapp}
      />
    </>
  );
}
