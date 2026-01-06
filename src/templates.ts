export interface Strategy {
  name: string;
  params: Record<string, any>;
}

export interface Validation {
  name: string;
  params: Record<string, any>;
}

export const STRATEGY_TEMPLATES: Record<string, Strategy> = {
  'erc20-balance-of': {
    name: 'erc20-balance-of',
    params: {
      address: '0x7e6E936B952674e76d9B5a92a95A409A6E1E2e80',
      symbol: 'YAM',
      decimals: 18
    }
  },
  'erc721': {
    name: 'erc721',
    params: {
      address: '0xBC4CA0EdA7647A8aB7C2061c2E118A18a936f13D',
      symbol: 'BAYC'
    }
  },
  'ticket': {
    name: 'ticket',
    params: {
      symbol: 'VOTE'
    }
  }
};
