export const SEAT_CLASS: Record<string, string> = {
  available: 'bg-success-bg text-success-text border-border hover:border-success',
  occupied: 'bg-danger-bg text-danger-text border-border hover:border-danger',
  expiring: 'bg-warning-bg text-warning-text border-border hover:border-warning',
  maintenance: 'bg-info-bg text-info-text border-border border-dashed hover:border-info',
  broken: 'bg-danger-bg text-danger-text border-border border-dashed opacity-75 hover:border-danger',
};
