export interface Lead {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  position?: string;
  status: string;
  source: string;
  value?: number;
  probability?: number;
  notes?: string;
  keyInformation?: string;
  interests: string[];
  tags: string[];
  chatbot: {
    id: string;
    name: string;
    websiteUrl?: string;
  };
  conversation?: {
    id: string;
    status: string;
    createdAt: string;
  };
  createdAt: string;
  updatedAt: string;
  lastContactedAt?: string;
  expectedCloseDate?: string;
}

export interface LeadStats {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  wonLeads: number;
  lostLeads: number;
  totalValue: number;
  weightedValue: number;
  conversionRate: string | number;
  avgConfidence: number;
  statusBreakdown?: Record<string, number>;
  sourceBreakdown?: Record<string, number>;
  leadsTrend?: Array<{ date: string; count: number }>;
}

export interface Chatbot {
  id: string;
  name: string;
  websiteUrl?: string;
}
