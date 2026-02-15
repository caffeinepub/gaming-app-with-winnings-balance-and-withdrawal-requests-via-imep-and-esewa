import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { WithdrawalRequest, WithdrawalStatus } from '../backend';
import { Principal } from '@icp-sdk/core/principal';

export function useGetAllWithdrawalRequestsAdmin() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Array<[Principal, WithdrawalRequest[]]>>({
    queryKey: ['allWithdrawalRequestsAdmin'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getAllWithdrawalRequestsAdmin();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useUpdateWithdrawalRequestStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      user,
      requestIndex,
      newStatus,
      rejectionReason,
    }: {
      user: Principal;
      requestIndex: bigint;
      newStatus: WithdrawalStatus;
      rejectionReason: string | null;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updateWithdrawalRequestStatus(user, requestIndex, newStatus, rejectionReason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allWithdrawalRequestsAdmin'] });
      queryClient.invalidateQueries({ queryKey: ['myWithdrawalHistory'] });
    },
  });
}

export function useApproveAndInitiateEsewaPayout() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      user,
      requestIndex,
    }: {
      user: Principal;
      requestIndex: bigint;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.approveAndInitiateEsewaPayout(user, requestIndex);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allWithdrawalRequestsAdmin'] });
      queryClient.invalidateQueries({ queryKey: ['myWithdrawalHistory'] });
    },
  });
}
