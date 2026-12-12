// DATA FLOW: members_plans route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.
import { ADMIN_PLANS_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans.query_keys';
import {
  createAdminPlan,
  deleteAdminPlan,
  fetchAdminPlans,
  updateAdminPlan,
} from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans_api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/** Owns the Plans server-state lifecycle and stable feature query key. */
export function useAdminPlans(enabled = true) {
  return useQuery({
    queryKey: ADMIN_PLANS_QUERY_KEYS.list(),
    queryFn: fetchAdminPlans,
    enabled,
  });
}

export function useAdminPlansMutations() {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createAdminPlan>[0]) => createAdminPlan(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEYS.all });
    },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof updateAdminPlan>[1] }) =>
      updateAdminPlan(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEYS.all });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminPlan(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEYS.all });
    },
  });
  return { createMutation, updateMutation, deleteMutation } as const;
}
