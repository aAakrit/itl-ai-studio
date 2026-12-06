/* eslint-disable prettier/prettier */
import { Link } from "@tanstack/react-router";
import { Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMyPlans } from "@/hooks/useAccess";
import type { ProductPlan } from "@/services/access.service";
import { formatDate, subscriptionStatusClass, subscriptionStatusLabel } from "@/features/admin/users/admin-user-utils";

const INACTIVE_NOTE: Record<string, string> = {
  expired: "has expired",
  suspended: "is suspended",
  cancelled: "was cancelled",
};

function ProductRow({ title, hint, plan }: { title: string; hint: string; plan: ProductPlan }) {
  const active = plan.status === "active";
  return (
    <div className="rounded-xl border border-border/60 bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        {plan.status ? (
          <Badge className={subscriptionStatusClass(plan.status)}>{subscriptionStatusLabel(plan.status)}</Badge>
        ) : (
          <Badge className="bg-muted text-muted-foreground hover:bg-muted">Not subscribed</Badge>
        )}
      </div>

      {plan.status ? (
        <>
          <p className="mt-3 text-sm">
            <span className="font-medium">{plan.plan_name}</span>
            <span className="text-muted-foreground">
              {active
                ? ` · valid until ${formatDate(plan.valid_until)}`
                : ` · ${INACTIVE_NOTE[plan.status] ?? "is not active"}${plan.valid_until ? ` (ended ${formatDate(plan.valid_until)})` : ""}`}
            </span>
          </p>

          {/* More than one live plan: each is listed, and the date above is the latest of them. */}
          {active && plan.plans.length > 1 && (
            <ul className="mt-2 space-y-1 rounded-lg bg-secondary/40 p-3 text-xs">
              <li className="font-semibold">You have {plan.plans.length} active plans — access lasts until the latest end date:</li>
              {plan.plans.map((p, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-x-3 text-muted-foreground">
                  <span>{p.plan_name}</span>
                  <span>
                    {formatDate(p.start_date)} → {formatDate(p.expiry_date)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {!active && (
            <Button asChild size="sm" className="mt-3 rounded-lg gradient-primary text-primary-foreground shadow-soft">
              <Link to="/pricing">Renew</Link>
            </Button>
          )}
        </>
      ) : (
        <Button asChild size="sm" variant="outline" className="mt-3 rounded-lg">
          <Link to="/pricing">View plans</Link>
        </Button>
      )}
    </div>
  );
}

/**
 * The customer's plans — ITL AI (the web workspace) and ITL Bridge AI (the connectors) — each with
 * its status and final date. Shown even when a plan is suspended or expired, with a Renew button.
 * Admins and salesmen always have workspace access, so a note says so.
 */
export function MyPlansCard() {
  const { data } = useMyPlans();
  if (!data) return null;

  return (
    <Card className="mt-6 p-6 shadow-soft">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/8 text-primary">
          <Layers className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold">My plans</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Your subscriptions and when they end.</p>
        </div>
      </div>
      <div className="mt-5 grid gap-4">
        <ProductRow title="ITL AI" hint="The web workspace — Ask Bot, Case Law Research, Notice Reply and more." plan={data.itl_ai} />
        <ProductRow title="ITL Bridge AI" hint="GST AI and Income Tax AI inside Claude, ChatGPT and Gemini." plan={data.itl_bridge_ai} />
      </div>
      {(data.is_admin || data.is_staff) && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          Your account is {data.is_admin ? "an admin" : "a salesman"} account, so the workspace is always available to you
          regardless of a plan.
        </p>
      )}
    </Card>
  );
}
