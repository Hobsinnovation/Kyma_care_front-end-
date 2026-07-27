export type Permission = {
  id: number;
  name: string;
};

export type Role = {
  id: number;
  name: 'chairman' | 'admin' | 'manager' | string;
  permissions?: Permission[];
};

export type User = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  is_active: boolean;
  roles: Role[];
};

export type ApiEnvelope<T> = {
  status: boolean;
  code: number;
  message: string;
  data: T;
  errors: Record<string, string[]> | string[];
};

export type Paginated<T> = {
  current_page: number;
  data: T[];
  first_page_url: string;
  from: number | null;
  last_page: number;
  last_page_url: string;
  links: Array<{ url: string | null; label: string; active: boolean }>;
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number | null;
  total: number;
};

export type Activity = {
  id: string;
  type: 'expense' | 'rent';
  title: string;
  subtitle: string;
  amount: number;
  status: string;
  date: string | null;
};

export type DashboardSummary = {
  month_label: string;
  properties: number;
  active_tenants: number;
  expected_rent: number;
  rent_collected: number;
  outstanding_rent: number;
  campus_expenses: number;
  total_expenses: number;
  pending_approvals: number;
  recent_activity: Activity[];
};

export type Property = {
  id: number;
  code: string;
  name: string;
  address: string;
  property_type?: string | null;
  ownership_reference?: string | null;
  is_active: boolean;
  units_count?: number;
  created_at: string;
};

export type Tenant = {
  id: number;
  tenant_code: string;
  full_name: string;
  father_or_husband_name?: string | null;
  cnic?: string | null;
  cnic_expiry?: string | null;
  phone: string;
  alternate_phone?: string | null;
  email?: string | null;
  business_name?: string | null;
  ntn?: string | null;
  permanent_address?: string | null;
  current_address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  status: string;
  agreements_count?: number;
  documents_count?: number;
  created_at: string;
};
