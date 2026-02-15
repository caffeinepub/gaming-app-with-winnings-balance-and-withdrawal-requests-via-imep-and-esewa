import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { GameResult, Transaction } from '../backend';

export function useGetMyBalance() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<bigint>({
    queryKey: ['myBalance'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getMyBalance();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useGetMyGameResults() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<GameResult[]>({
    queryKey: ['myGameResults'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getMyGameResults();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useGetMyTransactionHistory() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Transaction[]>({
    queryKey: ['myTransactionHistory'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getMyTransactionHistory();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function usePlayCoinFlip() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (guess: boolean) => {
      if (!actor) throw new Error('Actor not available');
      return actor.playCoinFlip(guess);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myBalance'] });
      queryClient.invalidateQueries({ queryKey: ['myGameResults'] });
      queryClient.invalidateQueries({ queryKey: ['myTransactionHistory'] });
    },
  });
}

export function usePlayDiceRoll() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (guess: bigint) => {
      if (!actor) throw new Error('Actor not available');
      return actor.playDiceRoll(guess);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myBalance'] });
      queryClient.invalidateQueries({ queryKey: ['myGameResults'] });
      queryClient.invalidateQueries({ queryKey: ['myTransactionHistory'] });
    },
  });
}
