export interface Agent {
  id: string;
  user_id: string;
  name: string;
  solana_address: string;
  status: 'active' | 'inactive' | 'paused';
  created_at: string;
}

export interface Vault {
  id: string;
  agent_id: string;
  usdc_balance: number;
  total_spent: number;
  auto_pay_enabled: boolean;
  created_at: string;
}

export interface AvailableApi {
  id: string;
  name: string;
  endpoint: string;
  description: string;
  price_per_call: number;
  category: string;
  location: string;
  icon: string;
  active: boolean;
}

export interface AgentApiSubscription {
  id: string;
  agent_id: string;
  api_id: string;
  subscribed_at: string;
}

export interface Transaction {
  id: string;
  agent_id: string;
  api_id: string;
  amount_usdc: number;
  amount_inr: number;
  solana_tx_signature: string;
  dodo_address: string;
  status: 'pending' | 'confirmed' | 'failed' | 'settled';
  http_status: number;
  request_method: string;
  request_path: string;
  response_preview: string;
  created_at: string;
  confirmed_at: string | null;
  // joined
  available_apis?: AvailableApi;
  agents?: Agent;
}
