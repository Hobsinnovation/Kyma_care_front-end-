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
  chairman_residence_expenses?: number;
  tax_paid?: number;
  total_expenses: number;
  overdue_rent?: number;
  due_bills?: number;
  open_followups?: number;
  fund_balance?: number;
  accounts?: Array<{ id: number; name: string; type: string; balance: number }>;
  pending_approvals: number;
  recent_activity: Activity[];
};

export type DocumentRecord = {
  id: number;
  document_type: string;
  document_number?: string | null;
  original_name: string;
  mime_type?: string | null;
  size_bytes?: number | null;
  issued_at?: string | null;
  expires_at?: string | null;
  is_verified: boolean;
  remarks?: string | null;
  created_at: string;
};

export type PropertyUnit = {
  id: number;
  property_id: number;
  unit_no: string;
  unit_type?: string | null;
  floor?: string | null;
  area_sqft?: string | number | null;
  default_monthly_rent: string | number;
  electricity_meter_number?: string | null;
  water_connection_number?: string | null;
  notes?: string | null;
  status: 'vacant' | 'occupied' | 'maintenance';
  current_agreement?: Agreement | null;
  agreements?: Agreement[];
  created_at: string;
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
  occupied_units_count?: number;
  vacant_units_count?: number;
  maintenance_units_count?: number;
  expected_monthly_rent?: number;
  units?: PropertyUnit[];
  documents?: DocumentRecord[];
  created_at: string;
};

export type TenantNote = {
  id: number;
  medium: 'phone' | 'whatsapp' | 'meeting' | 'email' | 'written_notice' | 'other';
  subject: string;
  note: string;
  occurred_at: string;
  follow_up_at?: string | null;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'open' | 'completed' | 'cancelled';
  author?: Pick<User, 'id' | 'name'>;
  created_at: string;
};

export type Agreement = {
  id: number;
  tenant_id: number;
  property_unit_id: number;
  agreement_no: string;
  version: number;
  start_date: string;
  end_date: string;
  monthly_rent: string | number;
  security_deposit: string | number;
  due_day: number;
  annual_increase_percent: string | number;
  notice_period_days: number;
  special_terms?: string | null;
  witness_one_name?: string | null;
  witness_one_cnic?: string | null;
  witness_two_name?: string | null;
  witness_two_cnic?: string | null;
  status: 'draft' | 'active' | 'expired' | 'terminated' | 'renewed';
  activated_at?: string | null;
  terminated_at?: string | null;
  termination_reason?: string | null;
  tenant?: Tenant;
  unit?: PropertyUnit & { property?: Property };
  documents?: DocumentRecord[];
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
  agreements?: Agreement[];
  documents?: DocumentRecord[];
  notes?: TenantNote[];
  created_at: string;
};


export type CostCenter = {
  id: number;
  code: string;
  name: string;
  type: 'campus' | 'chairman_residence' | 'property' | 'administration' | 'tax';
  monthly_budget: string | number;
  is_active: boolean;
  utility_accounts?: UtilityAccount[];
};

export type ExpenseCategory = { id: number; code: string; name: string; parent_id?: number | null };
export type FundAccount = {
  id: number;
  code: string;
  name: string;
  type: 'cash' | 'bank' | 'central_fund' | 'campus_fund' | 'receivable';
  cost_center_id?: number | null;
  opening_balance: string | number;
  current_balance: number;
  is_active: boolean;
};
export type UtilityAccount = {
  id: number;
  cost_center_id: number;
  utility_type: string;
  provider: string;
  consumer_number: string;
  meter_number?: string | null;
  registered_name?: string | null;
  service_address?: string | null;
  expense_category_id?: number | null;
  default_amount?: string | number;
  billing_day?: number;
  due_day?: number;
  auto_generate?: boolean;
  is_active: boolean;
  cost_center?: CostCenter;
};
export type LookupData = { cost_centers: CostCenter[]; expense_categories: ExpenseCategory[]; fund_accounts: FundAccount[]; properties: Pick<Property, 'id'|'code'|'name'>[] };

export type RentPayment = {
  id: number;
  rent_invoice_id: number;
  fund_account_id?: number | null;
  receipt_no: string;
  payment_date: string;
  amount: string | number;
  payment_method: string;
  reference_no?: string | null;
  notes?: string | null;
  fund_account?: FundAccount;
};
export type RentInvoice = {
  id: number;
  agreement_id: number;
  invoice_no: string;
  period_start: string;
  period_end: string;
  due_date: string;
  rent_amount: string | number;
  arrears_amount: string | number;
  late_fee: string | number;
  waiver_amount: string | number;
  paid_amount: string | number;
  payable_amount?: number;
  balance_amount?: number;
  status: 'upcoming'|'due'|'partial'|'paid'|'overdue'|'waived';
  agreement?: Agreement;
  payments?: RentPayment[];
};
export type RentSummary = { year: number; month: number; invoice_count: number; expected: number; collected: number; outstanding: number; paid_count: number; partial_count: number; overdue_count: number };

export type Approval = { id: number; approvable_type: string; approvable_id: number; level: number; required_role: string; status: 'pending'|'approved'|'rejected'|'skipped'; remarks?: string | null; approvable?: Expense | TaxDue };
export type Expense = {
  id: number;
  expense_no: string;
  cost_center_id: number;
  expense_category_id: number;
  utility_account_id?: number | null;
  fund_account_id?: number | null;
  expense_date: string;
  billing_month?: string | null;
  bill_issue_date?: string | null;
  title: string;
  description?: string | null;
  vendor_name?: string | null;
  invoice_number?: string | null;
  amount: string | number;
  tax_amount: string | number;
  amount_after_due?: string | number | null;
  arrears_amount?: string | number;
  due_date?: string | null;
  paid_at?: string | null;
  payment_method: string;
  payment_reference?: string | null;
  status: 'draft'|'submitted'|'verified'|'approved'|'rejected'|'paid'|'reversed';
  rejection_reason?: string | null;
  is_recurring?: boolean;
  recurring_frequency?: string | null;
  cost_center?: CostCenter;
  category?: ExpenseCategory;
  utility_account?: UtilityAccount;
  fund_account?: FundAccount;
  documents?: DocumentRecord[];
  approvals?: Approval[];
  created_at: string;
};
export type TaxDue = {
  id: number;
  tax_no: string;
  cost_center_id?: number | null;
  property_id?: number | null;
  fund_account_id?: number | null;
  tax_type: string;
  tax_year: string;
  department: string;
  challan_number?: string | null;
  issue_date?: string | null;
  due_date: string;
  assessed_amount: string | number;
  penalty_amount: string | number;
  rebate_amount: string | number;
  paid_amount?: string | number;
  paid_at?: string | null;
  payment_reference?: string | null;
  status: string;
  property?: Property;
  cost_center?: CostCenter;
  documents?: DocumentRecord[];
};
export type FundTransaction = { id:number; transaction_no:string; transaction_date:string; direction:'debit'|'credit'; source_type:string; amount:string|number; description?:string|null; payment_method:string; reference_no?:string|null; related_account?:FundAccount };
export type MonthlyReport = { id:number; report_no:string; year:number; month:number; version:number; status:'draft'|'submitted'|'approved'|'locked'|'sent'; summary: Record<string, unknown>; pdf_path?:string|null; approved_at?:string|null; locked_at?:string|null; sent_at?:string|null; deliveries?: Array<{id:number;recipient_number:string;status:string;sent_at?:string|null}>; created_at:string };
export type CampusSummary = { id:number; code:string; name:string; address?:string|null; responsible_person?:string|null; phone?:string|null; email?:string|null; notes?:string|null; is_active:boolean; cost_center?:CostCenter; monthly_budget:number; monthly_expenses:number; pending_bills:number; utility_accounts_count:number };
export type FinancialSummary = { year:number; month:number; expected_rent:number; rent_collected:number; outstanding_rent:number; total_expenses:number; tax_paid:number; net_movement:number; cost_centers:Array<{id:number;name:string;type:string;budget:number;expense_total:number;transaction_count:number}>; expense_categories:Array<{name:string;amount:number}>; accounts:FundAccount[]; taxes:TaxDue[] };


export type ManagedUser = User & { created_at?: string; updated_at?: string };
export type ActivityLog = { id:number; action:string; subject_type?:string|null; subject_id?:number|null; old_values?:Record<string,unknown>|null; new_values?:Record<string,unknown>|null; ip_address?:string|null; user_agent?:string|null; user?:Pick<User,'id'|'name'|'email'>|null; created_at:string };
export type ReminderItem = { id:string; type:string; severity:'urgent'|'warning'|'info'; title:string; description:string; due_at?:string|null; href:string };
export type ReminderResponse = { counts:{total:number;urgent:number;warning:number;info:number}; items:ReminderItem[] };
export type OperationsSummary = { auto_utility_accounts:number; agreements_due_increase:number; overdue_rent:number; overdue_tax:number; expired_agreements:number };
export type MonthClosure = { id:number; year:number; month:number; status:'open'|'submitted'|'closed'; summary?:Record<string,number>|null; submitted_at?:string|null; closed_at?:string|null; reopened_at?:string|null; notes?:string|null; submitter?:Pick<User,'id'|'name'>|null; closer?:Pick<User,'id'|'name'>|null; reopener?:Pick<User,'id'|'name'>|null };
export type MonthClosureDetail = { closure:MonthClosure; checks:{pending_expenses:number;unpaid_rent_invoices:number;has_locked_report:boolean;summary:{expected_rent:number;rent_collected:number;outstanding_rent:number;expense_total:number;tax_paid:number;net_movement:number}} };
export type SystemSettings = { organization_name?:string|null; organization_address?:string|null; organization_phone?:string|null; chairman_whatsapp_number?:string|null; monthly_report_day?:string|number|null; currency_code?:string|null };
