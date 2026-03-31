import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Bombola, Utilizzo } from "../types";
import { useActor } from "./useActor";

export const BOMBOLE_QUERY_KEY = "bombole";

export function useGetBombole() {
  const { actor, isFetching } = useActor();
  return useQuery<Bombola[]>({
    queryKey: [BOMBOLE_QUERY_KEY],
    queryFn: async () => {
      if (!actor) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).getBombole() as Promise<Bombola[]>;
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAggiungiNuovaBombola() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation<boolean, Error, Bombola>({
    mutationFn: async (bombola: Bombola) => {
      if (!actor) throw new Error("Backend non disponibile");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).aggiungiNuovaBombola(bombola) as Promise<boolean>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [BOMBOLE_QUERY_KEY] });
    },
  });
}

export function useEsisteBombola() {
  const { actor } = useActor();
  return async (codice: string): Promise<boolean> => {
    if (!actor) return false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (actor as any).esisteBombola(codice) as Promise<boolean>;
  };
}

export function useAssegnaBombola() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation<boolean, Error, { codice: string; tecnico: string }>({
    mutationFn: async ({ codice, tecnico }) => {
      if (!actor) throw new Error("Backend non disponibile");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).assegnaBombola(codice, tecnico) as Promise<boolean>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [BOMBOLE_QUERY_KEY] });
    },
  });
}

export function useResaBombola() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation<boolean, Error, string>({
    mutationFn: async (codice: string) => {
      if (!actor) throw new Error("Backend non disponibile");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).resaBombola(codice) as Promise<boolean>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [BOMBOLE_QUERY_KEY] });
    },
  });
}

export function useRegistraUtilizzo() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation<boolean, Error, { codice: string; utilizzo: Utilizzo }>({
    mutationFn: async ({ codice, utilizzo }) => {
      if (!actor) throw new Error("Backend non disponibile");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).registraUtilizzo(
        codice,
        utilizzo,
      ) as Promise<boolean>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [BOMBOLE_QUERY_KEY] });
    },
  });
}

export function useDeleteBombola() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation<boolean, Error, string>({
    mutationFn: async (codice: string) => {
      if (!actor) throw new Error("Backend non disponibile");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).deleteBombola(codice) as Promise<boolean>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [BOMBOLE_QUERY_KEY] });
    },
  });
}

export function useGeneraReport() {
  const { actor } = useActor();
  return async (codice: string): Promise<string | null> => {
    if (!actor) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await (actor as any).generaReport(codice);
    // Result is Option<string>: {__kind__: 'Some', value: string} | {__kind__: 'None'}
    if (result && result.__kind__ === "Some") return result.value as string;
    return null;
  };
}

export function useEsportaBombole() {
  const { actor } = useActor();
  return async (): Promise<[string, Bombola][]> => {
    if (!actor) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (actor as any).esportaBombole() as Promise<[string, Bombola][]>;
  };
}

export function useImportaBombole() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation<boolean, Error, [string, Bombola][]>({
    mutationFn: async (dati) => {
      if (!actor) throw new Error("Backend non disponibile");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).importaBombole(dati) as Promise<boolean>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [BOMBOLE_QUERY_KEY] });
    },
  });
}
