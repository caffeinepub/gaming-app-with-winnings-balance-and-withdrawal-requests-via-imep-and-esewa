import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { WithdrawalRequest, WithdrawalMethod } from '../backend';

export function useGetMyWithdrawalHistory() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<WithdrawalRequest[]>({
    queryKey: ['myWithdrawalHistory'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getMyWithdrawalHistory();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useCreateWithdrawalRequest() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      method,
      destinationAccount,
      amount,
    }: {
      method: WithdrawalMethod;
      destinationAccount: string;
      amount: bigint;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.createWithdrawalRequest(method, destinationAccount, amount);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myBalance'] });
      queryClient.invalidateQueries({ queryKey: ['myWithdrawalHistory'] });
      queryClient.invalidateQueries({ queryKey: ['myTransactionHistory'] });
    },
  });
}
