/* eslint-disable prettier/prettier */
import { useMemo, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useActivateSubscription,
  useCancelSubscription,
  useCreateManualSubscription,
  useExtendSubscription,
  usePricing,
  useSuspendSubscription,
  useUpdateSubscription,
} from "@/hooks";
import type {
  BillingCycle,
  SubscriptionSource,
  SubscriptionStatus,
  SubscriptionSummary,
} from "@/types/admin";
import type { PricingPlan } from "@/types";
import { planBasePrice, planOptionLabel } from "@/lib/plans";
import { ConnectorAccessField } from "@/features/admin/Subscription/ConnectorAccessField";
import { NewSubscriptionDialog } from "@/features/admin/Subscription/NewSubscriptionDialog";
import {
  SalesmanPicker,
  SALESMAN_REQUIRED_MESSAGE,
  hasSalesmanChoice,
  type SalesmanChoice,
} from "@/features/admin/Subscription/SalesmanPicker";
import {
  ProductAccessField,
  accessFromProducts,
  productsFromAccess,
  type ProductAccess,
} from "@/features/admin/Subscription/ProductAccessField";
import {
  BILLING_CYCLE_OPTIONS,
  SUBSCRIPTION_SOURCE_OPTIONS,
  apiErrorMessage,
  formatDate,
  formatMoney,
  fromDateInput,
  toDateInput,
} from "./admin-user-utils";

const GST_RATE = 18;

/** Optional client-side preview only — the backend response is authoritative. */
function PricingPreview({
  plan,
  override,
}: {
  plan?: PricingPlan;
  override: string;
}) {
  const base = useMemo(() => {
    const parsed = Number(override);
    if (override !== "" && Number.isFinite(parsed)) return parsed;
    if (!plan) return null;
    return planBasePrice(plan);
  }, [override, plan]);

  if (base === null || base === undefined) {
    return (
      <div className="rounded-lg border border-dashed border-border/60 p-3 text-xs text-muted-foreground">
        Select a plan to preview pricing. Final amounts are calculated by the server.
      </div>
    );
  }

  const gst = Math.round(base * GST_RATE) / 100;
  return (
    <div className="space-y-1.5 rounded-lg border border-border/60 bg-secondary/30 p-3 text-xs">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Pricing preview
      </p>
      <Row label="Base price" value={formatMoney(base)} />
      <Row label={`GST ${GST_RATE}%`} value={formatMoney(gst)} />
      <Separator className="my-1.5" />
      <Row label="Payable amount" value={formatMoney(base + gst)} strong />
      <p className="pt-1 text-[11px] text-muted-foreground">
        Preview only — the saved subscription uses server-calculated amounts.
      </p>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={strong ? "font-semibold text-foreground" : "text-foreground"}>{value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Create manual subscription                                         */
/* ------------------------------------------------------------------ */

export function CreateSubscriptionDialog({
  open,
  onOpenChange,
  userId,
  userName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: number;
  userName?: string | null;
}) {
  // Same form as Admin > Subscriptions > New subscription (plans, Demo, salesman, stacking), for one user.
  return <NewSubscriptionDialog open={open} onOpenChange={onOpenChange} fixedUser={{ id: userId, name: userName }} />;
}

/* ------------------------------------------------------------------ */
/* Edit subscription                                                  */
/* ------------------------------------------------------------------ */

const STATUS_OPTIONS: { value: SubscriptionStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
];

export function EditSubscriptionDialog({
  open,
  onOpenChange,
  subscription,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription: SubscriptionSummary;
}) {
  const { data: pricing } = usePricing();
  const plans = (pricing?.plans ?? []) as PricingPlan[];
  const update = useUpdateSubscription();

  const [planId, setPlanId] = useState(subscription.plan_id ?? "");
  const initialAccess = accessFromProducts(subscription.products);
  const [access, setAccess] = useState<ProductAccess>(initialAccess);
  const [status, setStatus] = useState<SubscriptionStatus>(
    (subscription.status as SubscriptionStatus) ?? "active",
  );
  const [startDate, setStartDate] = useState(toDateInput(subscription.start_date));
  const [expiryDate, setExpiryDate] = useState(toDateInput(subscription.expiry_date));
  const [renewalDate, setRenewalDate] = useState(toDateInput(subscription.renewal_date));
  const [autoRenew, setAutoRenew] = useState(Boolean(subscription.auto_renew));
  const [notes, setNotes] = useState(subscription.notes ?? "");
  const [reason, setReason] = useState("");
  // A salesman (or an explicit "direct sale") is mandatory on every edit.
  const initialSalesman: SalesmanChoice = {
    salesmanId: subscription.salesman_id ?? null,
    direct: Boolean(subscription.direct_sale) && subscription.salesman_id == null,
  };
  const [salesman, setSalesman] = useState<SalesmanChoice>(initialSalesman);
  const [triedSave, setTriedSave] = useState(false);

  // Dates are only sent when they were actually changed, so saving something else never rewrites them.
  const initialStart = toDateInput(subscription.start_date);
  const initialExpiry = toDateInput(subscription.expiry_date);
  const initialRenewal = toDateInput(subscription.renewal_date);

  const planChanged = planId !== (subscription.plan_id ?? "");

  // Final amount the customer pays (GST included). GST is calculated from it by the server.
  const initialTotal = Number(subscription.payable_amount ?? 0);
  const [totalInput, setTotalInput] = useState(
    subscription.payable_amount != null ? String(initialTotal) : "",
  );
  const totalValue = totalInput.trim() === "" ? null : Number(totalInput);
  const totalInvalid = totalValue != null && (!Number.isFinite(totalValue) || totalValue < 0);
  const totalChanged = totalValue != null && !totalInvalid && totalValue !== initialTotal;
  const effectiveTotal = totalChanged && totalValue != null ? totalValue : initialTotal;

  // A renewal bill is suggested when the amount changed or the end date moved forward.
  const expiryExtended = expiryDate !== initialExpiry && expiryDate > initialExpiry;
  const [billChoice, setBillChoice] = useState<boolean | null>(null);
  // Changing the plan re-prices from the pricing page, so a bill is possible even though the box still shows the old amount.
  const repriced = planChanged && !totalChanged;
  const billPossible = effectiveTotal > 0 || repriced;
  const issueBill = billPossible && (billChoice ?? (totalChanged || expiryExtended));

  const cycleChanged = access !== initialAccess;

  const submit = () => {
    if (!subscription.id) return;
    if (!hasSalesmanChoice(salesman)) {
      setTriedSave(true);
      toast.error(SALESMAN_REQUIRED_MESSAGE);
      return;
    }
    if (totalInvalid) {
      toast.error("Enter a valid final amount (0 or more).");
      return;
    }
    const salesmanChanged =
      salesman.salesmanId !== initialSalesman.salesmanId || salesman.direct !== initialSalesman.direct;
    update.mutate(
      {
        id: subscription.id,
        patch: {
          plan_id: planChanged ? planId || undefined : undefined,
          // Only sent when the admin changed it — otherwise a plan change decides the products.
          products: access !== initialAccess ? productsFromAccess(access) : undefined,
          status,
          start_date: startDate !== initialStart ? fromDateInput(startDate, "start") : undefined,
          expiry_date: expiryDate !== initialExpiry ? fromDateInput(expiryDate, "end") : undefined,
          renewal_date: renewalDate !== initialRenewal ? fromDateInput(renewalDate, "noon") : undefined,
          salesman_id: salesmanChanged ? salesman.salesmanId : undefined,
          direct_sale: salesmanChanged ? salesman.direct : undefined,
          auto_renew: autoRenew,
          notes: notes.trim() || undefined,
          reason: reason.trim() || undefined,
          override_payable_amount: totalChanged && totalValue != null ? totalValue : undefined,
          issue_renewal_bill: issueBill ? true : undefined,
        },
      },
      {
        onSuccess: (saved) => {
          const s = saved as SubscriptionSummary;
          const base =
            s?.payable_amount != null
              ? `Subscription updated — payable ${formatMoney(s.payable_amount)}`
              : "Subscription updated";
          toast.success(s?.bill_number ? `${base} · bill ${s.bill_number} issued` : base);
          onOpenChange(false);
        },
        onError: (e) => toast.error(apiErrorMessage(e, "Couldn't update the subscription.")),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit subscription</DialogTitle>
          <DialogDescription>
            {subscription.plan_name ?? "Current subscription"} · #{subscription.id}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label>Plan</Label>
              <Select value={planId} onValueChange={setPlanId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a plan" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {planOptionLabel(p)}
                    </SelectItem>
                  ))}
                  {planId && !plans.some((p) => p.id === planId) && (
                    <SelectItem value={planId}>{subscription.plan_name ?? planId}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <ProductAccessField value={access} onChange={setAccess} />
            <SalesmanPicker value={salesman} onChange={setSalesman} showError={triedSave} />
            {(access === "bundle" || access === "bridge") && subscription.user_id != null && (
              <div className="sm:col-span-2">
                <ConnectorAccessField userId={subscription.user_id} />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as SubscriptionStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-start">Start date</Label>
              <Input
                id="e-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-expiry">Expiry date</Label>
              <Input
                id="e-expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-renewal">Renewal date</Label>
              <Input
                id="e-renewal"
                type="date"
                value={renewalDate}
                onChange={(e) => setRenewalDate(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between self-end rounded-lg border border-border/60 px-3 py-2">
              <Label htmlFor="e-auto" className="text-sm font-normal">
                Auto renew
              </Label>
              <Switch id="e-auto" checked={autoRenew} onCheckedChange={setAutoRenew} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="e-total">Final amount (₹, GST included)</Label>
              <Input
                id="e-total"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={totalInput}
                onChange={(e) => setTotalInput(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                The total the customer pays. Base price and GST are worked out from it automatically
                (CGST + SGST or IGST, by the customer's state).
                {subscription.payable_amount != null &&
                  ` Current: ${formatMoney(subscription.payable_amount)}.`}
              </p>
            </div>
            <div className="col-span-2 flex items-start justify-between gap-3 rounded-lg border border-border/60 px-3 py-2">
              <div className="space-y-0.5">
                <Label htmlFor="e-bill" className="text-sm font-normal">
                  Issue a new bill for this renewal
                </Label>
                <p className="text-xs text-muted-foreground">
                  {!billPossible
                    ? "Enter a final amount above zero to issue a bill."
                    : repriced
                      ? "A new bill is created for the new plan's price, with its own number; earlier bills stay as they are."
                      : `A new bill for ${formatMoney(effectiveTotal)} is created with its own number; earlier bills stay as they are.`}
                </p>
              </div>
              <Switch
                id="e-bill"
                checked={issueBill}
                disabled={!billPossible}
                onCheckedChange={setBillChoice}
              />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="e-notes">Notes</Label>
              <Textarea
                id="e-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="e-reason">Reason (recorded in the audit trail)</Label>
              <Input id="e-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>

          {planChanged && (
            <div className="flex gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <p>
                Changing the plan re-snapshots the pricing. The server recalculates base price, GST and
                payable amount — unless you also type a final amount above, which then wins.
              </p>
            </div>
          )}
          {cycleChanged && (
            <div className="flex gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <p>
                Product access changes take effect immediately. Removing ITL Bridge AI also revokes the
                customer's Bridge access.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={update.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={update.isPending} className="gap-1.5">
            {update.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save subscription
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Extend subscription                                                */
/* ------------------------------------------------------------------ */

export function ExtendSubscriptionDialog({
  open,
  onOpenChange,
  subscription,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription: SubscriptionSummary;
}) {
  const extend = useExtendSubscription();
  const [days, setDays] = useState("30");
  const [reason, setReason] = useState("");

  const parsedDays = Number(days);
  const valid = Number.isInteger(parsedDays) && parsedDays > 0 && parsedDays <= 3650;

  const projectedExpiry = useMemo(() => {
    if (!valid || !subscription.expiry_date) return null;
    const d = new Date(subscription.expiry_date);
    if (Number.isNaN(d.getTime())) return null;
    d.setDate(d.getDate() + parsedDays);
    return d.toISOString();
  }, [valid, parsedDays, subscription.expiry_date]);

  const submit = () => {
    if (!subscription.id || !valid) return;
    extend.mutate(
      { id: subscription.id, payload: { days: parsedDays, reason: reason.trim() || undefined } },
      {
        onSuccess: (saved) => {
          const s = saved as SubscriptionSummary;
          toast.success(
            s?.expiry_date
              ? `Extended — new expiry ${formatDate(s.expiry_date)}`
              : "Subscription extended",
          );
          onOpenChange(false);
        },
        onError: (e) => toast.error(apiErrorMessage(e, "Couldn't extend the subscription.")),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Extend subscription</DialogTitle>
          <DialogDescription>{subscription.plan_name ?? `#${subscription.id}`}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2">
            <span className="text-muted-foreground">Current expiry</span>
            <span className="font-medium">{formatDate(subscription.expiry_date)}</span>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="days">Extension days</Label>
            <Input
              id="days"
              type="number"
              min={1}
              max={3650}
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
            {!valid && (
              <p className="text-xs text-destructive">Enter a whole number between 1 and 3650.</p>
            )}
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2">
            <span className="text-muted-foreground">Projected new expiry</span>
            <span className="font-medium">
              {projectedExpiry ? formatDate(projectedExpiry) : "Calculated by the server"}
            </span>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="x-reason">Reason</Label>
            <Input id="x-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={extend.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid || extend.isPending} className="gap-1.5">
            {extend.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Extend
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Suspend / cancel / activate                                        */
/* ------------------------------------------------------------------ */

export type SubscriptionAction = "suspend" | "cancel" | "activate";

const ACTION_COPY: Record<
  SubscriptionAction,
  { title: string; description: string; confirm: string; requireReason: boolean; destructive: boolean }
> = {
  suspend: {
    title: "Suspend subscription",
    description:
      "The subscription entitlement is paused. This does not suspend the user's account — use the user actions for that.",
    confirm: "Suspend subscription",
    requireReason: false,
    destructive: false,
  },
  cancel: {
    title: "Cancel subscription",
    description:
      "Cancelling ends this subscription entitlement. A reason is required and is recorded in the audit trail.",
    confirm: "Cancel subscription",
    requireReason: true,
    destructive: true,
  },
  activate: {
    title: "Activate subscription",
    description: "The subscription entitlement becomes active immediately.",
    confirm: "Activate subscription",
    requireReason: false,
    destructive: false,
  },
};

export function SubscriptionActionDialog({
  action,
  onOpenChange,
  subscription,
}: {
  action: SubscriptionAction | null;
  onOpenChange: (open: boolean) => void;
  subscription: SubscriptionSummary;
}) {
  const [reason, setReason] = useState("");
  const suspend = useSuspendSubscription();
  const cancel = useCancelSubscription();
  const activate = useActivateSubscription();

  const copy = action ? ACTION_COPY[action] : null;
  const pending = suspend.isPending || cancel.isPending || activate.isPending;
  const blocked = Boolean(copy?.requireReason && !reason.trim());

  const submit = () => {
    if (!action || !subscription.id) return;
    const mutation = action === "suspend" ? suspend : action === "cancel" ? cancel : activate;
    mutation.mutate(
      { id: subscription.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(
            action === "suspend"
              ? "Subscription suspended"
              : action === "cancel"
                ? "Subscription cancelled"
                : "Subscription activated",
          );
          setReason("");
          onOpenChange(false);
        },
        onError: (e) => toast.error(apiErrorMessage(e, "The action couldn't be completed.")),
      },
    );
  };

  return (
    <Dialog open={action !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy?.title}</DialogTitle>
          <DialogDescription>{copy?.description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="a-reason">
            Reason {copy?.requireReason ? "(required)" : "(optional)"}
          </Label>
          <Textarea
            id="a-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
            Close
          </Button>
          <Button
            onClick={submit}
            disabled={pending || blocked}
            className="gap-1.5"
            variant={copy?.destructive ? "destructive" : "default"}
          >
            {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {copy?.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
