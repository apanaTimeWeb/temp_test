export type ManagerAccountsDailySettlementQueryValue = string | string[] | undefined;

export interface ManagerAccountsDailySettlementSearchParams {
  view?: ManagerAccountsDailySettlementQueryValue;
  id?: ManagerAccountsDailySettlementQueryValue;
  date?: ManagerAccountsDailySettlementQueryValue;
  horizon?: ManagerAccountsDailySettlementQueryValue;
  status?: ManagerAccountsDailySettlementQueryValue;
  shift?: ManagerAccountsDailySettlementQueryValue;
  q?: ManagerAccountsDailySettlementQueryValue;
}

export interface ManagerAccountsDailySettlementMainProps {
  view?: string;
  id?: string;
}
