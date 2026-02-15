import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { EsewaMerchantConfig } from '../backend';

export function useGetEsewaConfig() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<EsewaMerchantConfig | null>({
    queryKey: ['esewaConfig'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getEsewaMerchantConfig();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useSaveEsewaConfig() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (config: EsewaMerchantConfig) => {
      if (!actor) throw new Error('Actor not available');
      return actor.setEsewaMerchantConfig(config);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['esewaConfig'] });
    },
  });
}
