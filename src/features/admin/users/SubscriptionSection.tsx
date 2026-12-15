/* eslint-disable prettier/prettier */
import { useState } from "react";
import { CircleSlash, Pencil, PlayCircle, PauseCircle, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminUserDetail, SubscriptionChange, SubscriptionSummary } from "@/types/admin";
import { useSalesmen } from "@/hooks/useAdminBilling";
import { productsLabel } from "@/lib/plans";
import {
  CreateSubscriptionDialog,
  EditSubscriptionDialog,
  SubscriptionActionDialog,
  type SubscriptionAction,
} from "./SubscriptionDialogs";
import {
  EMPTY,
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  subscriptionStatusClass,
  subscriptionStatusLabel,
  titleCase,
} from "./admin-user-utils";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 break-words text-sm">{value}</p>
    </div>
  );
}

/** Where this customer stands today: the final date for each product, every live plan, and why the workspace is (not) open. */
function AccessOverview({
  active,
  accessUntil,
  workspace,
  salesmanName,
}: {
  active: SubscriptionSummary[];
  accessUntil?: AdminUserDetail["access_until"];
  workspace?: AdminUserDetail["workspace_access"];
  salesmanName: (id?: number | null) => string | null;
}) {
  const until = (v?: string | null) => (v ? `until ${formatDate(v)}` : "no active plan");
  return (
    <div className="space-y-3 rounded-lg border border-border/60 bg-secondary/30 p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Access summary</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">ITL AI (workspace)</p>
          <p className="text-sm font-semibold">{until(accessUntil?.itl_ai)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">ITL Bridge AI (connectors)</p>
          <p className="text-sm font-semibold">{until(accessUntil?.itl_bridge_ai)}</p>
        </div>
      </div>
      {workspace && (
        <p className="text-xs">
          <span className="font-semibold">Workspace access: {workspace.allowed ? "Yes" : "No"}</span>
          <span className="text-muted-foreground"> — {workspace.reason}</span>
        </p>
      )}
      {active.length > 1 && (
        <div className="space-y-1.5 border-t border-border/60 pt-3">
          <p className="text-xs font-semibold text-amber-600">
            This customer has {active.length} active plans — access lasts until the latest end date.
          </p>
          {active.map((s, i) => (
            <div key={s.id ?? i} className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
              <span className="font-medium">
                {s.plan_name ?? EMPTY} · {productsLabel(s.products)}
              </span>
              <span className="text-muted-foreground">
                {formatDate(s.start_date)} → {formatDate(s.expiry_date)}
                {salesmanName(s.salesman_id) ? ` · ${salesmanName(s.salesman_id)}` : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const CHANGE_ACTIONS: Record<string, string> = {
  "subscription.created_manual": "Created",
  "subscription.created_complimentary": "Created (complimentary)",
  "subscription.updated": "Edited",
  "subscription.extended": "Extended",
  "subscription.active": "Activated",
  "subscription.suspended": "Suspended",
  "subscription.cancelled": "Cancelled",
  "subscription.purchased": "Purchased",
  "subscription.renewed": "Renewed (purchase)",
  "subscription.record": "Current record",
};

function changeActionLabel(action: string) {
  return CHANGE_ACTIONS[action] ?? titleCase(action.replace(/^subscription\./, ""));
}

const PRODUCT_NAMES: Record<string, string> = { itl_ai: "ITL AI", itl_bridge_ai: "ITL Bridge AI" };

function formatChangeValue(field: string, value: string | null) {
  if (value == null || value === "") return EMPTY;
  if (field.endsWith("_date")) return formatDate(value);
  if (["base_price", "gst_amount", "payable_amount"].includes(field)) return formatMoney(Number(value));
  if (field === "products") return value.split(", ").map((p) => PRODUCT_NAMES[p] ?? p).join(" + ");
  if (field === "status" || field === "source") return titleCase(value);
  return value;
}

export function SubscriptionSection({
  userId,
  userName,
  subscription,
  history,
  changes,
  activeSubscriptions,
  accessUntil,
  workspaceAccess,
}: {
  userId: number;
  userName?: string | null;
  subscription?: SubscriptionSummary | null;
  history?: SubscriptionSummary[] | null;
  /** Line items for every edit of the customer's one subscription (newest first). */
  changes?: SubscriptionChange[] | null;
  activeSubscriptions?: SubscriptionSummary[] | null;
  accessUntil?: AdminUserDetail["access_until"];
  workspaceAccess?: AdminUserDetail["workspace_access"];
}) {
  const { data: salesmen } = useSalesmen(true);
  const salesmanName = (id?: number | null) => (id ? (salesmen ?? []).find((m) => m.id === id)?.name ?? `#${id}` : null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [action, setAction] = useState<SubscriptionAction | null>(null);

  const current = subscription?.id ? subscription : null;
  const rows = history ?? [];
  const status = (current?.status ?? "").toLowerCase();
  // One subscription per customer: it is edited (plan, products, dates) rather than extended or
  // added to. "New subscription" is only offered while the customer has none (cancelled rows are history).
  const hasSubscription = [current, ...rows].some(
    (s) => s?.id != null && (s.status ?? "").toLowerCase() !== "cancelled",
  );

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">Current subscription</p>
        {!hasSubscription && (
          <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New subscription
          </Button>
        )}
      </div>

      <AccessOverview
        active={activeSubscriptions ?? []}
        accessUntil={accessUntil}
        workspace={workspaceAccess}
        salesmanName={salesmanName}
      />

      {!current ? (
        <p className="rounded-lg border border-dashed border-border/60 p-6 text-center text-sm text-muted-foreground">
          No Subscription
        </p>
      ) : (
        <div className="min-w-0 rounded-lg border border-border/60 p-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p className="text-base font-semibold">{current.plan_name ?? EMPTY}</p>
            <Badge className={subscriptionStatusClass(current.status)}>
              {subscriptionStatusLabel(current.status)}
            </Badge>
            <Badge variant="outline">{titleCase(current.billing_cycle)}</Badge>
            <Badge variant="outline">{titleCase(current.source)}</Badge>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            <Field label="Plan ID" value={current.plan_id ?? EMPTY} />
            <div className="col-span-2">
              <Field label="Products" value={productsLabel(current.products)} />
            </div>
            <Field label="Base price" value={formatMoney(current.base_price)} />
            <Field
              label="GST rate"
              value={current.gst_rate === null || current.gst_rate === undefined ? EMPTY : `${current.gst_rate}%`}
            />
            <Field label="GST amount" value={formatMoney(current.gst_amount)} />
            <Field label="Payable amount" value={formatMoney(current.payable_amount)} />
            <Field label="Start date" value={formatDate(current.start_date)} />
            <Field label="Expiry date" value={formatDate(current.expiry_date)} />
            <Field
              label="Remaining days"
              value={
                current.remaining_days === null || current.remaining_days === undefined
                  ? EMPTY
                  : `${formatNumber(current.remaining_days)} days`
              }
            />
            <Field label="Renewal date" value={formatDate(current.renewal_date)} />
            <Field label="Auto renew" value={current.auto_renew ? "Yes" : "No"} />
            <Field label="Salesman" value={salesmanName(current.salesman_id) ?? (current.direct_sale ? "Direct sale (no salesman)" : EMPTY)} />
            <div className="col-span-2 sm:col-span-4">
              <Field label="Notes" value={current.notes || EMPTY} />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border/60 pt-4">
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
            {status !== "active" && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => setAction("activate")}
              >
                <PlayCircle className="h-3.5 w-3.5" /> Activate
              </Button>
            )}
            {status === "active" && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => setAction("suspend")}
              >
                <PauseCircle className="h-3.5 w-3.5" /> Suspend
              </Button>
            )}
            {status !== "cancelled" && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-destructive"
                onClick={() => setAction("cancel")}
              >
                <CircleSlash className="h-3.5 w-3.5" /> Cancel
              </Button>
            )}
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-sm font-semibold">Change history</p>
        {(changes ?? []).length === 0 ? (
          <p className="rounded-lg border border-dashed border-border/60 p-4 text-center text-sm text-muted-foreground">
            No changes recorded for this user's subscription yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border/60">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action date</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>What changed</TableHead>
                  <TableHead>Salesman</TableHead>
                  <TableHead>Done by</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(changes ?? []).map((c, i) => (
                  <TableRow key={c.id ?? `record-${c.subscription_id}-${i}`} className="align-top">
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(c.action_date)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant="outline" className="text-[11px]">
                        {changeActionLabel(c.action)}
                      </Badge>
                    </TableCell>
                    <TableCell className="min-w-[260px]">
                      {c.changes.length === 0 ? (
                        <span className="text-xs text-muted-foreground">No field changes</span>
                      ) : (
                        <ul className="space-y-0.5 text-xs">
                          {c.changes.map((x) => (
                            <li key={x.field}>
                              <span className="text-muted-foreground">{x.label}: </span>
                              {x.before != null && (
                                <>
                                  <span className="text-muted-foreground line-through">
                                    {formatChangeValue(x.field, x.before)}
                                  </span>
                                  <span className="mx-1 text-muted-foreground">→</span>
                                </>
                              )}
                              <span className="font-medium">{formatChangeValue(x.field, x.after)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {c.reason && <p className="mt-1 text-[11px] text-muted-foreground">Reason: {c.reason}</p>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{c.salesman ?? EMPTY}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {c.performed_by ?? "Customer / system"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {createOpen && (
        <CreateSubscriptionDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          userId={userId}
          userName={userName}
        />
      )}
      {current && editOpen && (
        <EditSubscriptionDialog
          key={`edit-${current.id}`}
          open={editOpen}
          onOpenChange={setEditOpen}
          subscription={current}
        />
      )}
      {current && action && (
        <SubscriptionActionDialog
          key={`action-${action}-${current.id}`}
          action={action}
          onOpenChange={(open) => !open && setAction(null)}
          subscription={current}
        />
      )}
    </div>
  );
}
