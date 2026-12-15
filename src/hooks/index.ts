/* eslint-disable prettier/prettier */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { homeService } from "@/services/home.service";
import { aboutService } from "@/services/about.service";
import { pricingService } from "@/services/pricing.service";
import { faqService } from "@/services/faq.service";
import { contactService } from "@/services/contact.service";
import { workspaceService, chatService } from "@/services/workspace.service";
import { adminService, adminNotificationService, analyticsService, auditLogService, conversationService, paymentService, subscriptionService, userService } from "@/services/admin.service";
import { workspaceSettingsService } from "@/services/workspace-settings.service";
import { checkoutService } from "@/services/checkout.service";
import { legalService } from "@/services/legal.service";
import { cmsContentService, cmsService, navigationService } from "@/services/cms.service";
import { featureService } from "@/services/features.service";
import { permissionService } from "@/services/permissions.service";
import { notificationService } from "@/services/notifications.service";
import { searchService } from "@/services/search.service";
import { globalSettingsService } from "@/services/settings.service";
import { widgetService } from "@/services/widgets.service";
import { formService } from "@/services/forms.service";
import { adminBridgeService, bridgeService } from "@/services/bridge.service";


/* Existing (preserved) */
export const useHome = () => useQuery({ queryKey: ["home"], queryFn: () => homeService.getHome() });
export const useAbout = () => useQuery({ queryKey: ["about"], queryFn: () => aboutService.getAbout() });
export const usePricing = () => useQuery({ queryKey: ["pricing"], queryFn: () => pricingService.getPlans() });
export const useFAQ = () => useQuery({ queryKey: ["faq"], queryFn: () => faqService.getFaqs() });
export const useContact = () => useQuery({ queryKey: ["contact"], queryFn: () => contactService.getInfo() });

export const useWorkspaceModules = () =>
  useQuery({ queryKey: ["workspace", "modules"], queryFn: () => workspaceService.getModules() });
export const usePromptSuggestions = (moduleId?: string) =>
  useQuery({ queryKey: ["workspace", "suggestions", moduleId], queryFn: () => workspaceService.getSuggestions(moduleId) });
export const useChatThreads = (moduleId: string, toolId: string) =>
  useQuery({
    queryKey: ["chat", "threads", moduleId, toolId],
    queryFn: () => chatService.listThreads(moduleId, toolId),
  });
export const useChatFolders = () =>
  useQuery({ queryKey: ["chat", "folders"], queryFn: () => workspaceService.getFolders() });

export const useDeleteThread = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => chatService.deleteThread(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chat", "threads"] }),
  });
};

export const useRenameThread = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => chatService.renameThread(id, title),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chat", "threads"] }),
  });
};

export const useArchiveThread = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) => chatService.archiveThread(id, archived),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chat", "threads"] }),
  });
};

/* ---------- Workspace settings ---------- */

export const useWorkspaceSettingsAdmin = () =>
  useQuery({ queryKey: ["admin", "workspace-settings"], queryFn: () => workspaceSettingsService.getAdmin() });

export const useUpdateWorkspaceSettingsAdmin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: WorkspaceSettingsUpdate) => workspaceSettingsService.updateAdmin(patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "workspace-settings"] }),
  });
};

export const useMyWorkspaceSettings = () =>
  useQuery({ queryKey: ["workspace", "settings"], queryFn: () => workspaceSettingsService.getMine() });

export const useUpdateMyWorkspaceSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: UserPreferencesUpdate) => workspaceSettingsService.updateMine(patch),
    onSuccess: (data) => queryClient.setQueryData(["workspace", "settings"], data),
  });
};

const ADMIN_STALE = 5 * 60_000;
export const useAdminMetrics = () => useQuery({ queryKey: ["admin", "metrics"], queryFn: () => adminService.getMetrics(), staleTime: 60_000, refetchInterval: 60_000 });
export const useAdminUsers = (params: UserListParams,) => useQuery({ queryKey: ["admin", "users", params], queryFn: () => adminService.getUsers(params), staleTime: ADMIN_STALE, placeholderData: keepPreviousData,});

export const useAdminUserDetail = (id: number | null) =>
  useQuery({
    queryKey: ["admin", "users", "detail", id],
    queryFn: () => adminService.getUser(id!),
    enabled: id != null,
  });

export const useAdminUserHistory = (
  id: number | null,
  params?: { page?: number; limit?: number },
) =>
  useQuery({
    queryKey: ["admin", "users", "history", id, params],
    queryFn: () => adminService.getUserHistory(id!, params),
    enabled: id != null,
    placeholderData: keepPreviousData,
  });

export const useAdminUserUsage = (id: number | null, days = 90) =>
  useQuery({
    queryKey: ["admin", "users", "usage", id, days],
    queryFn: () => adminService.getUserUsage(id!, { days }),
    enabled: id != null,
    placeholderData: keepPreviousData,
  });

function useAdminUserMutation<T = void>(mutationFn: (id: number, arg: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, arg }: { id: number; arg: T }) => mutationFn(id, arg),
    onSuccess: () => {
      // Every action (approve/suspend/delete/update) changes what the list
      // and the detail view should show — invalidate both broadly rather
      // than trying to patch the cache by hand.
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

type ReasonArg = { reason?: string } | undefined;

export const useApproveUser = () =>
  useAdminUserMutation<ReasonArg>((id, arg) => adminService.approveUser(id, arg?.reason));
export const useSuspendUser = () =>
  useAdminUserMutation<ReasonArg>((id, arg) => adminService.suspendUser(id, arg?.reason));
export const useDeleteUser = () =>
  useAdminUserMutation<ReasonArg>((id, arg) => adminService.deleteUser(id, arg?.reason));
export const useUpdateUser = () =>
  useAdminUserMutation<Record<string, unknown>>((id, patch) => adminService.updateUser(id, patch));

export const useExportUsers = () =>
  useMutation({
    mutationFn: (payload: { user_ids: number[]; format: "xlsx" | "docx" | "pdf"; detail: "short" | "full" }) =>
      adminService.exportUsers(payload),
  });

/* ---------- Admin subscriptions ---------- */

export const useAdminSubscriptions = (params: SubscriptionListParams) =>
  useQuery({
    queryKey: ["admin", "subscriptions", params],
    queryFn: () => subscriptionService.list(params),
    placeholderData: keepPreviousData,
  });

export const useAdminSubscription = (id: number | null) =>
  useQuery({
    queryKey: ["admin", "subscriptions", "detail", id],
    queryFn: () => subscriptionService.get(id!),
    enabled: id != null,
  });

/**
 * Every subscription mutation invalidates users + subscriptions so the list,
 * the user detail and any subscription view all reflect the new state.
 */
function useSubscriptionMutation<TVars>(mutationFn: (vars: TVars) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "subscriptions"] });
      // An edit can issue a renewal bill + payment record.
      queryClient.invalidateQueries({ queryKey: ["admin", "bills"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "payments"] });
    },
  });
}

export const useCreateManualSubscription = () =>
  useSubscriptionMutation((payload: SubscriptionCreateManual) =>
    subscriptionService.createManual(payload),
  );

export const useUpdateSubscription = () =>
  useSubscriptionMutation(({ id, patch }: { id: number; patch: SubscriptionUpdate }) =>
    subscriptionService.update(id, patch),
  );

export const useExtendSubscription = () =>
  useSubscriptionMutation(({ id, payload }: { id: number; payload: SubscriptionExtend }) =>
    subscriptionService.extend(id, payload),
  );

export const useSuspendSubscription = () =>
  useSubscriptionMutation(({ id, reason }: { id: number; reason?: string }) =>
    subscriptionService.suspend(id, reason),
  );

export const useCancelSubscription = () =>
  useSubscriptionMutation(({ id, reason }: { id: number; reason?: string }) =>
    subscriptionService.cancel(id, reason),
  );

export const useActivateSubscription = () =>
  useSubscriptionMutation(({ id, reason }: { id: number; reason?: string }) =>
    subscriptionService.activate(id, reason),
  );

/* ---------- Admin payments ---------- */

export const useAdminPayments = (params: PaymentListParams) =>
  useQuery({
    queryKey: ["admin", "payments", params],
    queryFn: () => paymentService.list(params),
    placeholderData: keepPreviousData,
  });

export const useAdminPayment = (id: number | null) =>
  useQuery({
    queryKey: ["admin", "payments", "detail", id],
    queryFn: () => paymentService.get(id!),
    enabled: id != null,
  });

export const useRecordCashPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CashPaymentCreate) => paymentService.recordCash(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "subscriptions"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
};

export const useDownloadReceipt = () =>
  useMutation({
    mutationFn: ({ id, format }: { id: number; format?: "pdf" | "docx" }) =>
      paymentService.downloadReceipt(id, format ?? "pdf"),
  });

/* ---------- User-facing checkout ---------- */

export const useInitiatePayment = () =>
  useMutation({
    mutationFn: (payload: PaymentInitiateRequest) => checkoutService.initiate(payload),
  });

export const usePaymentStatus = (orderId: string | null, opts?: { refetchInterval?: number }) =>
  useQuery({
    queryKey: ["payments", "status", orderId],
    queryFn: () => checkoutService.status(orderId!),
    enabled: Boolean(orderId),
    refetchInterval: opts?.refetchInterval,
  });

export const useRecheckPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => checkoutService.recheck(orderId),
    onSuccess: (data) => {
      queryClient.setQueryData(["payments", "status", data.order_id], data);
    },
  });
};

export const useAdminNav = () => useQuery({ queryKey: ["admin", "nav"], queryFn: () => adminService.getNav(), staleTime: Infinity });

/* ---------- Admin notifications ---------- */

export const useAdminNotifications = (params: AdminNotificationListParams) =>
  useQuery({
    queryKey: ["admin", "notifications", params],
    queryFn: () => adminNotificationService.list(params),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => adminNotificationService.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "notifications"] }),
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => adminNotificationService.markAllRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "notifications"] }),
  });
};

/* ---------- Admin conversations (Logs) ---------- */

export const useAdminConversations = (params: AdminConversationListParams) =>
  useQuery({
    queryKey: ["admin", "conversations", params],
    queryFn: () => conversationService.list(params),
    placeholderData: keepPreviousData,
  });

export const useAdminConversation = (id: number | null) =>
  useQuery({
    queryKey: ["admin", "conversations", "detail", id],
    queryFn: () => conversationService.get(id!),
    enabled: id != null,
  });

export const useAdminUserConversations = (userId: number | null, params: { page?: number; limit?: number }) =>
  useQuery({
    queryKey: ["admin", "users", userId, "conversations", params],
    queryFn: () => conversationService.listForUser(userId!, params),
    enabled: userId != null,
  });

export const useAdminUserConversation = (userId: number | null, conversationId: number | null) =>
  useQuery({
    queryKey: ["admin", "users", userId, "conversations", "detail", conversationId],
    queryFn: () => conversationService.getForUser(userId!, conversationId!),
    enabled: userId != null && conversationId != null,
  });

/* ---------- Admin audit logs ---------- */

export const useAdminAuditLogs = (params: AdminAuditLogListParams) =>
  useQuery({
    queryKey: ["admin", "audit-logs", params],
    queryFn: () => auditLogService.list(params),
    placeholderData: keepPreviousData,
  });

export const useAdminAuditActions = () =>
  useQuery({
    queryKey: ["admin", "audit-logs", "actions"],
    queryFn: () => auditLogService.listActions(),
    staleTime: 5 * 60_000,
  });
export const useAnalytics = () => useQuery({ queryKey: ["analytics"], queryFn: () => analyticsService.getOverview(), staleTime: ADMIN_STALE });

export const useAiAnalytics = (params?: { start_date?: string; end_date?: string }) =>
  useQuery({
    queryKey: ["admin", "ai-analytics", params],
    queryFn: () => analyticsService.getAiAnalytics(params),
    staleTime: ADMIN_STALE,
  });

export const useAiHealth = () =>
  useQuery({
    queryKey: ["admin", "ai-health"],
    queryFn: () => analyticsService.getAiHealth(),
    // A live status check, not cached data — keep it reasonably fresh
    // while the admin has this page open.
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
export const useMe = (enabled = true) => useQuery({ queryKey: ["me"], queryFn: () => userService.me(), enabled, staleTime: ADMIN_STALE });

export const useLegal = (slug: string) =>
  useQuery({ queryKey: ["legal", slug], queryFn: () => legalService.getDoc(slug) });

/* Phase 1.5 additions */
export const useCmsPage = (slug: string) =>
  useQuery({ queryKey: ["cms", "page", slug], queryFn: () => cmsService.getPage(slug) });
export const useCmsPages = () =>
  useQuery({ queryKey: ["cms", "pages"], queryFn: () => cmsService.listPages() });
export const useNavigation = () =>
  useQuery({ queryKey: ["navigation"], queryFn: () => navigationService.getNavigation() });

export const useCmsContentPages = () =>
  useQuery({ queryKey: ["cms", "content-pages"], queryFn: () => cmsContentService.listPages() });

export const useCmsContentPage = (route: string | null) =>
  useQuery({
    queryKey: ["cms", "content-page", route],
    queryFn: () => cmsContentService.getPage(route as string),
    enabled: Boolean(route),
  });

export const useFeatureFlags = () =>
  useQuery({ queryKey: ["features"], queryFn: () => featureService.list() });
export const useRoles = () =>
  useQuery({ queryKey: ["roles"], queryFn: () => permissionService.listRoles() });

export const useNotifications = () =>
  useQuery({ queryKey: ["notifications"], queryFn: () => notificationService.list() });

export const useSearchIndex = () =>
  useQuery({ queryKey: ["search", "index"], queryFn: () => searchService.index() });

export const useGlobalSettings = () =>
  useQuery({ queryKey: ["settings", "global"], queryFn: () => globalSettingsService.get() });

export const useDashboardWidgets = () =>
  useQuery({ queryKey: ["dashboard", "widgets"], queryFn: () => widgetService.list() });

export const useForms = () =>
  useQuery({ queryKey: ["forms"], queryFn: () => formService.list() });

/* Convenience hooks */
export { useFeatureFlagStore } from "@/store/featureFlagStore";
export { usePermissionStore } from "@/store/permissionStore";
export { useNotificationStore } from "@/store/notificationStore";
export { useModalStore, modal } from "@/store/modalStore";
export { useCommandStore } from "@/store/commandStore";

import { useFeatureFlagStore } from "@/store/featureFlagStore";
import { usePermissionStore } from "@/store/permissionStore";
import type {
  AdminAuditLogListParams,
  AdminConversationListParams,
  AdminNotificationListParams,
  CashPaymentCreate,
  PaymentInitiateRequest,
  PaymentListParams,
  SubscriptionCreateManual,
  SubscriptionExtend,
  SubscriptionListParams,
  SubscriptionUpdate,
  UserListParams,
  UserPreferencesUpdate,
  WorkspaceSettingsUpdate,
} from "@/types/admin";
import { BridgeCustomerListParams } from "@/types/bridge";

export const useFeatureFlag = (key: string) =>
  useFeatureFlagStore((s) => s.isEnabled(key));

export const usePermission = (permission: string) =>
  usePermissionStore((s) => s.can(permission));

/* ---------- ITL Bridge AI ---------- */

export const useMyBridgeStatus = () =>
  useQuery({
    queryKey: ["bridge", "status"],
    queryFn: () => bridgeService.getMyStatus(),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

export const useBridgeDecision = () =>
  useMutation({
    mutationFn: (payload: { txn: string; return_url?: string | null; decision: "allow" | "cancel" }) =>
      bridgeService.decide(payload),
  });

export const useAdminBridgeStats = () =>
  useQuery({ queryKey: ["admin", "bridge", "stats"], queryFn: () => adminBridgeService.stats(), retry: false });

export const useAdminBridgePlans = () =>
  useQuery({ queryKey: ["admin", "bridge", "plans"], queryFn: () => adminBridgeService.plans(), retry: false });

export const useAdminBridgeCustomers = (params: BridgeCustomerListParams) =>
  useQuery({
    queryKey: ["admin", "bridge", "customers", params],
    queryFn: () => adminBridgeService.customers(params),
    placeholderData: keepPreviousData,
    retry: false,
  });

function useAdminBridgeMutation<TVars, TData = unknown>(mutationFn: (vars: TVars) => Promise<TData>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Every action changes limits, counts or statuses shown on the page.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "bridge"] }),
  });
}

type BridgeLimits = { daily_limit: number | null; daily_doc_limit: number | null };

export const useSetBridgePlanLimits = () =>
  useAdminBridgeMutation(({ plan, limits }: { plan: string; limits: BridgeLimits }) =>
    adminBridgeService.setPlanLimits(plan, limits),
  );

export const useSetBridgeCustomerLimits = () =>
  useAdminBridgeMutation(({ userId, limits }: { userId: string; limits: BridgeLimits }) =>
    adminBridgeService.setCustomerLimits(userId, limits),
  );

export const useSetBridgeCustomerStatus = () =>
  useAdminBridgeMutation(({ userId, status }: { userId: string; status: "active" | "suspended" }) =>
    adminBridgeService.setCustomerStatus(userId, status),
  );

export const useRevokeBridgeCustomer = () =>
  useAdminBridgeMutation((userId: string) => adminBridgeService.revokeCustomer(userId));

export const useResyncBridge = () => useAdminBridgeMutation(() => adminBridgeService.resync());
