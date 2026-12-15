/* eslint-disable prettier/prettier */
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useCreateManualSubscription, usePricing } from "@/hooks";
import type { AdminUser, BillingCycle, SubscriptionSource } from "@/types/admin";
import type { PricingPlan } from "@/types";
import { ProductAccessField, productsFromAccess, type ProductAccess } from "./ProductAccessField";
import { UserPicker } from "./UserPicker";
import { Checkbox } from "@/components/ui/checkbox";
import {
  BILLING_CYCLE_OPTIONS,
  SUBSCRIPTION_SOURCE_OPTIONS,
  apiErrorMessage,
  formatMoney,
  fromDateInput,
} from "@/features/admin/users/admin-user-utils";
import { planBasePrice, planOptionLabel } from "@/lib/plans";
import {
  SalesmanPicker,
  SALESMAN_REQUIRED_MESSAGE,
  hasSalesmanChoice,
  type SalesmanChoice,
} from "./SalesmanPicker";

const GST_RATE = 18;

/**
 * Same create-subscription flow as the per-user dialog, but with a user
 * search built in — used from the global Admin > Subscriptions page where
 * there's no user already in context.
 */
export function NewSubscriptionDialog({
  open,
  onOpenChange,
  fixedUser,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Used from a user's own page: the user is already known, so no search box. */
  fixedUser?: { id: number; name?: string | null };
}) {
  const { data: pricing } = usePricing();
  const plans = (pricing?.plans ?? []) as PricingPlan[];
  const create = useCreateManualSubscription();

  const [user, setUser] = useState<AdminUser | null>(null);
  const [planId, setPlanId] = useState("");
  const [access, setAccess] = useState<ProductAccess>("plan");
  const [source, setSource] = useState<SubscriptionSource>("manual");
  // Mandatory: a named salesman, or an explicit "Direct sale (no salesman)".
  const [salesman, setSalesman] = useState<SalesmanChoice>({ salesmanId: null, direct: false });
  const [triedSave, setTriedSave] = useState(false);
  // Start when the customer's current plan for the same product(s) ends (so the dates stack, not overlap).
  const [stack, setStack] = useState(true);
  const [override, setOverride] = useState("");
  const [startDate, setStartDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");

  const isDemo = planId === "demo";
  const plan = plans.find((p) => p.id === planId);
  const previewBase = useMemo(() => {
    if (isDemo) return null;
    const parsed = Number(override);
    if (override !== "" && Number.isFinite(parsed)) return parsed;
    if (!plan) return null;
    return planBasePrice(plan);
  }, [override, plan, isDemo]);

  const reset = () => {
    setUser(null);
    setPlanId("");
    setSalesman({ salesmanId: null, direct: false });
    setTriedSave(false);
    setStack(true);
    setOverride("");
    setStartDate("");
    setExpiryDate("");
    setNotes("");
  };

  const submit = () => {
    const target = fixedUser ?? (user ? { id: user.id, name: user.name } : null);
    if (!target) {
      toast.error("Select a user first.");
      return;
    }
    if (!planId) {
      toast.error("Select a plan first.");
      return;
    }
    if (!hasSalesmanChoice(salesman)) {
      setTriedSave(true);
      toast.error(SALESMAN_REQUIRED_MESSAGE);
      return;
    }
    if (isDemo && (!startDate || !expiryDate)) {
      toast.error("A demo needs a start date and an end date.");
      return;
    }
    if (startDate && expiryDate && expiryDate < startDate) {
      toast.error("The end date must be after the start date.");
      return;
    }
    const parsedOverride = Number(override);
    create.mutate(
      {
        user_id: target.id,
        plan_id: planId,
        products: productsFromAccess(access),
        source,
        salesman_id: salesman.salesmanId,
        direct_sale: salesman.direct,
        start_after_current: !isDemo && stack && !startDate,
        override_base_price:
          !isDemo && override !== "" && Number.isFinite(parsedOverride) ? parsedOverride : null,
        override_start_date: fromDateInput(startDate, "start") ?? null,
        override_expiry_date: fromDateInput(expiryDate, "end") ?? null,
        notes: notes.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success(`Subscription created${target.name ? ` for ${target.name}` : ""}`);
          reset();
          onOpenChange(false);
        },
        onError: (e) => toast.error(apiErrorMessage(e, "Couldn't create the subscription.")),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New subscription</DialogTitle>
          <DialogDescription>{fixedUser ? `For ${fixedUser.name ?? `user #${fixedUser.id}`}` : "Create a subscription for any user."}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {fixedUser ? null : (
            <div className="space-y-1.5">
              <Label>User</Label>
              <UserPicker value={user} onChange={setUser} />
            </div>
          )}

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
                  {/* Admin-only: not on the pricing page. You choose the dates yourself. */}
                  <SelectItem value="demo">Demo (admin only — set the dates yourself)</SelectItem>
                </SelectContent>
              </Select>
              {isDemo && (
                <p className="text-[11px] text-muted-foreground">
                  A trial with no charge. It ends automatically as soon as the customer buys a real plan.
                </p>
              )}
            </div>
            <ProductAccessField value={access} onChange={setAccess} allowPlanDefault />
            <div className="space-y-1.5">
              <Label>Source</Label>
              <Select value={source} onValueChange={(v) => setSource(v as SubscriptionSource)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUBSCRIPTION_SOURCE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <SalesmanPicker value={salesman} onChange={setSalesman} showError={triedSave} />
            </div>
            {!isDemo && (
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="new-sub-override">Price override (optional)</Label>
              <Input
                id="new-sub-override"
                type="number"
                min={0}
                placeholder="Leave blank to use the plan price"
                value={override}
                onChange={(e) => setOverride(e.target.value)}
              />
            </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="new-sub-start">{isDemo ? "Start date *" : "Start date (optional)"}</Label>
              <Input
                id="new-sub-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-sub-expiry">{isDemo ? "End date *" : "Expiry date (optional)"}</Label>
              <Input
                id="new-sub-expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
            {!isDemo && (
              <label className="col-span-2 flex items-start gap-2 text-xs text-muted-foreground">
                <Checkbox checked={stack && !startDate} disabled={Boolean(startDate)} onCheckedChange={(v) => setStack(v === true)} className="mt-0.5" />
                <span>
                  If the customer already has an active plan for the same product(s), start this one when that plan ends
                  (so the time adds on instead of overlapping). Ignored when you pick a start date.
                </span>
              </label>
            )}
          </div>

          {previewBase !== null && (
            <div className="space-y-1.5 rounded-lg border border-border/60 bg-secondary/30 p-3 text-xs">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Pricing preview
              </p>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Base price</span>
                <span>{formatMoney(previewBase)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">GST {GST_RATE}%</span>
                <span>{formatMoney(Math.round(previewBase * GST_RATE) / 100)}</span>
              </div>
              <Separator className="my-1.5" />
              <div className="flex items-center justify-between font-semibold text-foreground">
                <span>Payable amount</span>
                <span>{formatMoney(previewBase + Math.round(previewBase * GST_RATE) / 100)}</span>
              </div>
              <p className="pt-1 text-[11px] text-muted-foreground">
                Preview only — the saved subscription uses server-calculated amounts.
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="new-sub-notes">Notes</Label>
            <Textarea
              id="new-sub-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={create.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={create.isPending} className="gap-1.5">
            {create.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Create subscription
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
