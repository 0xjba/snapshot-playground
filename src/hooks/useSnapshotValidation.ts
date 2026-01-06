import snapshot from '@snapshot-labs/snapshot.js';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { Strategy, Validation } from '../templates';

const network = '1'; // Mainnet

export interface ValidationResult {
  isValid: boolean;
  eligible: boolean;
  scores: number[];
  totalScore: number;
  loading: boolean;
  error: Error | null;
}

// Fetch all strategies from Score API
export const useSnapshotStrategies = () => {
  return useQuery({
    queryKey: ['snapshotStrategies'],
    queryFn: async () => {
      const res = await fetch('https://score.snapshot.org/api/strategies');
      const data = await res.json();
      return data;
    },
    staleTime: Infinity,
  });
};

// Fetch all validations from Score API
export const useSnapshotValidations = () => {
  return useQuery({
    queryKey: ['snapshotValidations'],
    queryFn: async () => {
      const res = await fetch('https://score.snapshot.org/api/validations');
      const data = await res.json();
      return data;
    },
    staleTime: Infinity,
  });
};

export const useSnapshotValidation = () => {
  const mutation = useMutation({
    mutationFn: async ({
      address,
      validation,
      strategies,
      space
    }: {
      address: string;
      validation: Validation | null;
      strategies: Strategy[];
      space: string;
    }) => {
      let isValid = true;

      // 1. Run Validation Strategy (The Bouncer)
      if (validation) {
        isValid = await snapshot.utils.validate(
          validation.name,
          address,
          space,
          network,
          'latest',
          validation.params
        );
      }

      // 2. Run Voting Strategies (The Weight)
      let individualScores: number[] = [];
      let totalScore = 0;

      if (strategies.length > 0) {
        const scores = await snapshot.utils.getScores(
          space,
          strategies,
          network,
          [address],
          'latest'
        );

        individualScores = strategies.map((_, index) => {
          return scores[index][address] || 0;
        });

        totalScore = individualScores.reduce((a, b) => a + b, 0);
      }

      return { isValid, eligible: true, scores: individualScores, totalScore };
    }
  });

  return {
    validate: mutation.mutate,
    data: mutation.data,
    loading: mutation.isPending,
    error: mutation.error as Error | null,
    reset: mutation.reset
  };
};
