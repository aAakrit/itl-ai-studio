export interface AdminDashboardOverview {
  metrics: Array<{ key: string; label: string; value: string; delta: number; trend: number[] }>;
  plan_distribution: Array<{ label: string; count: number }>;
  monthly: {
    labels: string[];
    users: number[];
    subscriptions: number[];
    revenue_collected: number[];
    ai_queries: number[];
  };
  totals: {
    total_users: number;
    active_users: number;
    active_subscriptions: number;
    revenue_collected: number;
    ai_queries: number;
  };
  generated_at: string;
}

/* eslint-disable prettier/prettier */

/* ------------------------------------------------------------------ */
/* Admin user list query params — mirrors GET /admin/users            */
/* ------------------------------------------------------------------ */

export interface UserListParams {
  page?: number;
  limit?: number;
  /** Return every matching user id ({ids, total}) instead of one page — powers "Select all N matching". */
  ids_only?: boolean;

  search?: string;

  role?: string;
  status?: string;
  plan?: string;

  subscription_status?: string;
  payment_type?: string;
  payment_status?: string;

  expiry_window?: string;
  expiry_from?: string;
  expiry_to?: string;

  registration_from?: string;
  registration_to?: string;
  approval_status?: string;

  state?: string;
  city?: string;

  /** itl_ai | itl_bridge_ai */
  product?: string;

  sort?: string;
  order?: "asc" | "desc";
}

/* ------------------------------------------------------------------ */
/* Backend enums (wire values — never send display labels)            */
/* ------------------------------------------------------------------ */

export type SubscriptionStatus =
  | "pending"
  | "active"
  | "suspended"
  | "cancelled"
  | "expired";

export type PaymentType = "paytm" | "cash" | "complimentary";
export type PaymentStatus = "pending" | "success" | "failed" | "refunded";
export type BillingCycle = "monthly" | "yearly" | "3year" | "5year";
export type SubscriptionSource = "manual" | "complimentary";

/* ------------------------------------------------------------------ */
/* Response shapes                                                    */
/* ------------------------------------------------------------------ */

export interface SubscriptionSummary {
  id: number | null;
  user_id?: number | null;
  user_name?: string | null;
  user_email?: string | null;
  plan_id: string | null;
  plan_name: string | null;
  billing_cycle: string | null;
  products?: string[] | null;
  term_years?: number | null;
  salesman_id?: number | null;
  /** True when "Direct sale (no salesman)" was chosen explicitly. */
  direct_sale?: boolean;
  status: string | null;
  source: string | null;
  base_price: number | null;
  gst_rate: number | null;
  gst_amount: number | null;
  payable_amount: number | null;
  start_date: string | null;
  expiry_date: string | null;
  renewal_date: string | null;
  auto_renew: boolean;
  remaining_days: number | null;
  notes: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  /** Only on the response of an edit that issued a renewal bill. */
  bill_number?: string | null;
}

export interface PaymentSummary {
  id: number | null;
  status: string | null;
  type: string | null;
  gateway: string | null;
  amount: number | null;
  currency: string | null;
  invoice_number: string | null;
  receipt_number: string | null;
  paid_at: string | null;
  order_id: string | null;
}

export interface AIUsageSummary {
  daily_limit: number | null;
  daily_used: number;
  daily_remaining: number | null;

  monthly_limit: number | null;
  monthly_used: number;
  monthly_remaining: number | null;

  yearly_limit: number | null;
  yearly_used: number;
  yearly_remaining: number | null;

  token_balance: number | null;
  tokens_used: number;

  reset_frequency: string | null;
  last_reset_at: string | null;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  mobile?: string | null;
  telephone?: string | null;
  firm?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  plan?: string | null;
  role: string;
  status: string;
  last_login?: string | null;
  created_at: string;
  product?: "itl_ai" | "itl_bridge_ai";

  is_founder_member?: boolean;
  founder_details?: string | null;
  /** How many live plans the customer holds (the table shows "+N more" when > 1). */
  active_subscription_count?: number;

  subscription?: SubscriptionSummary | null;
  payment?: PaymentSummary | null;
  ai_usage?: AIUsageSummary | null;
}

export interface AdminUserDetail extends AdminUser {
  gstin?: string | null;
  is_admin?: boolean;
  is_staff?: boolean;
  approved_at?: string | null;
  approved_by?: string | null;
  updated_at?: string | null;
  subscription_history?: SubscriptionSummary[] | null;
  /** One line item per edit of the customer's one subscription, newest first. */
  subscription_changes?: SubscriptionChange[] | null;
  /** Every live plan, each with its own end date. */
  active_subscriptions?: SubscriptionSummary[] | null;
  /** The final date each product stays available until (across all live plans). */
  access_until?: { itl_ai: string | null; itl_bridge_ai: string | null } | null;
  /** Whether the customer can open the ITL AI workspace, and why. */
  workspace_access?: { allowed: boolean; reason: string } | null;
}

/** Payload for PUT /admin/users/{id} — password is write-only, never returned. */
export interface AdminUserUpdate {
  name?: string;
  firm?: string;
  mobile?: string;
  telephone?: string;
  gstin?: string;
  address?: string;
  city?: string;
  state?: string;
  pin_code?: string;
  status?: string;
  is_admin?: boolean;
  is_staff?: boolean;
  is_founder_member?: boolean;
  founder_details?: string | null;
  password?: string;
}

export interface AdminAuditEvent {
  id: number;
  timestamp: string;
  action: string;
  performed_by: string | null;
  description: string | null;
  /** One readable line of what changed, e.g. "expiry date: 2026-12-01 → 2027-12-01". */
  summary?: string | null;
  previous_value?: Record<string, unknown> | null;
  new_value?: Record<string, unknown> | null;
  target_type?: string | null;
  target_id?: number | null;
  /** What the entry is about, e.g. "Subscription #12", "Payment #40". */
  target_label?: string | null;
}

export interface SubscriptionChange {
  id: number | null;
  subscription_id: number;
  /** e.g. subscription.updated, subscription.extended, subscription.created_manual */
  action: string;
  action_date: string | null;
  performed_by: string | null;
  salesman: string | null;
  reason: string | null;
  changes: { field: string; label: string; before: string | null; after: string | null }[];
}

/* Users > View > AI Usage — GET /admin/users/{id}/usage */
export interface UsageCount {
  searches: number;
  documents: number;
  active_days: number;
}

export interface BridgeUsageTotals {
  today: UsageCount;
  last_7_days: UsageCount;
  last_30_days: UsageCount;
  this_month: UsageCount;
  this_year: UsageCount;
  all_time: UsageCount;
}

export interface BridgeConnectorUsage {
  key: string;
  label: string;
  configured: boolean;
  /** Set when the live status couldn't be read; saved history is still shown. */
  live_error: string | null;
  plan: string | null;
  plan_status: string | null;
  expires_at: string | null;
  today: {
    searches: number | null;
    documents: number | null;
    search_limit: number | null;
    document_limit: number | null;
  };
  totals: BridgeUsageTotals;
  /** When the website started saving this customer's usage; nothing earlier exists. */
  tracking_since: string | null;
  daily: {
    date: string;
    searches: number;
    documents: number;
    search_limit: number | null;
    document_limit: number | null;
  }[];
}

export interface WebsiteAiUsage {
  totals: Record<
    "today" | "last_7_days" | "last_30_days" | "this_month" | "this_year" | "all_time",
    { questions: number; deep_research: number; active_days: number }
  >;
  by_type: { type: string; questions: number }[];
  daily: { date: string; questions: number; deep_research: number; web_search: number }[];
}

export interface UserUsageHistory {
  days: number;
  bridge: { timezone: string; connectors: BridgeConnectorUsage[] };
  website_ai: WebsiteAiUsage;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

/* ------------------------------------------------------------------ */
/* Subscription request payloads                                      */
/* ------------------------------------------------------------------ */

export interface SubscriptionListParams {
  page?: number;
  limit?: number;
  status?: string;
  plan_id?: string;
  source?: string;
  search?: string;
  expiry_window?: string;
  expiry_from?: string;
  expiry_to?: string;
  /** itl_ai | itl_bridge_ai */
  product?: string;
}

export interface SubscriptionCreateManual {
  user_id: number;
  plan_id: string;
  /** Ignored by the server — the plan defines the term. */
  billing_cycle?: BillingCycle;
  /** Product access override; omit to use what the plan includes. */
  products?: string[];
  /** The salesman this subscription is credited to. Required: a salesman_id, or direct_sale. */
  salesman_id?: number | null;
  direct_sale?: boolean;
  /** Start when the customer's current plan for the same product(s) ends. */
  start_after_current?: boolean;
  source: SubscriptionSource;
  override_base_price?: number | null;
  override_start_date?: string | null;
  override_expiry_date?: string | null;
  notes?: string | null;
}

export interface SubscriptionUpdate {
  plan_id?: string;
  billing_cycle?: BillingCycle;
  /** itl_ai, itl_bridge_ai, or both. */
  products?: string[];
  salesman_id?: number | null;
  /** Explicit "Direct sale (no salesman)". A salesman or this is required on every edit. */
  direct_sale?: boolean;
  status?: SubscriptionStatus;
  start_date?: string;
  expiry_date?: string;
  renewal_date?: string;
  auto_renew?: boolean;
  notes?: string;
  reason?: string;
  /** FINAL amount the customer pays, GST included — base price and GST are worked out from it. */
  override_payable_amount?: number;
  /** Issue a new bill (and payment record) for this renewal. */
  issue_renewal_bill?: boolean;
}

export interface SubscriptionExtend {
  days: number;
  reason?: string;
}

/* ------------------------------------------------------------------ */
/* Payment request/response payloads — mirrors GET/POST /admin/payments */
/* ------------------------------------------------------------------ */

export interface PaymentListParams {
  page?: number;
  limit?: number;
  status?: PaymentStatus | string;
  gateway?: PaymentType | string;
  search?: string;
  date_from?: string;
  date_to?: string;
}

export interface AdminPayment {
  id: number;
  user_id: number;
  subscription_id: number | null;
  gateway: string;
  status: string;
  order_id: string;
  gateway_txn_id: string | null;
  plan_id: string;
  plan_name: string;
  base_price: number;
  gst_rate: number;
  gst_amount: number;
  payable_amount: number;
  currency: string;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_mobile?: string | null;
  invoice_number: string | null;
  receipt_number: string | null;
  payment_notes?: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface CashPaymentCreate {
  user_id: number;
  plan_id: string;
  billing_cycle?: BillingCycle;
  override_base_price?: number | null;
  salesman_id?: number | null;
  payment_notes?: string | null;
}

/* ------------------------------------------------------------------ */
/* Admin notifications                                                 */
/* ------------------------------------------------------------------ */

export type AdminNotificationType = "user_pending_approval" | "payment_completed" | "subscription_expiring";

export interface AdminNotification {
  id: number;
  type: AdminNotificationType;
  title: string;
  body?: string | null;
  target_type?: "user" | "payment" | "subscription" | null;
  target_id?: number | null;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
}

export interface AdminNotificationListParams {
  page?: number;
  limit?: number;
  unread_only?: boolean;
}

/* ------------------------------------------------------------------ */
/* Admin > Logs — AI conversations across all users                    */
/* ------------------------------------------------------------------ */

export interface AdminConversationSummary {
  id: number;
  title: string;
  provider: string;
  tool: string;
  module: string;
  status: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  last_message_at?: string | null;
  user_id: number;
  user_name: string;
  user_email: string;
}

export interface AdminConversationListParams {
  page?: number;
  limit?: number;
  user_id?: number;
  module?: string;
  tool?: string;
  search?: string;
}

export interface AdminConversationMessage {
  id: number;
  role: string;
  content: string;
  created_at: string;
  [key: string]: unknown;
}

export interface AdminConversationDetail extends AdminConversationSummary {
  messages: AdminConversationMessage[];
}

/* ------------------------------------------------------------------ */
/* Admin > Audit logs                                                  */
/* ------------------------------------------------------------------ */

export interface AdminAuditLogEntry {
  id: number;
  actor_id: number | null;
  actor_name: string | null;
  actor_email: string | null;
  action: string;
  target_type: string;
  target_id: number;
  previous_value?: Record<string, unknown> | null;
  new_value?: Record<string, unknown> | null;
  reason?: string | null;
  created_at: string;
}

export interface AdminAuditLogListParams {
  page?: number;
  limit?: number;
  actor_id?: number;
  action?: string;
  target_type?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
}

/* ------------------------------------------------------------------ */
/* Workspace settings — admin-configured, applied to every workspace   */
/* ------------------------------------------------------------------ */

export interface WorkspaceSettings {
  allow_conversation_export: boolean;
  show_citations_by_default: boolean;
  default_module: string;
  announcement_banner?: string | null;
  support_email?: string | null;
  updated_at?: string;
}

export interface WorkspaceSettingsUpdate {
  allow_conversation_export?: boolean;
  show_citations_by_default?: boolean;
  default_module?: string;
  announcement_banner?: string | null;
  support_email?: string | null;
}

/* User-facing effective settings = admin defaults merged with their own preferences. */
export interface EffectiveWorkspaceSettings {
  theme: "light" | "dark" | "system";
  compact_mode: boolean;
  show_citations: boolean;
  allow_conversation_export: boolean;
  default_module: string;
  announcement_banner?: string | null;
  support_email?: string | null;
}

export interface UserPreferencesUpdate {
  theme?: "light" | "dark" | "system";
  compact_mode?: boolean;
  show_citations?: boolean;
}

/* ------------------------------------------------------------------ */
/* User-facing checkout — POST /payments/initiate                      */
/* ------------------------------------------------------------------ */

export interface PaymentInitiateRequest {
  plan_id: string;
  billing_cycle?: BillingCycle;
}

export interface PaymentInitiateResponse {
  order_id: string;
  amount: number;
  txn_token: string;
  paytm_params: {
    mid: string | null;
    orderId: string;
    txnToken: string;
    /** Paytm JS Checkout SDK script — load this, then window.Paytm.CheckoutJS.init()/.invoke(). */
    scriptUrl: string;
    isStaging: boolean;
    /** false = no callbackUrl was sent to Paytm: run the checkout in-page (redirect:false). Absent on older servers = true. */
    useCallback?: boolean;
  };
}