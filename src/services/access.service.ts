import { api } from "@/services/api/api";

export interface MyAccess {
  /** May use the ITL AI workspace (admin, staff, or an active plan that includes ITL AI). */
  workspace: boolean;
  /** Has an active plan that includes ITL Bridge AI. */
  bridge: boolean;
  is_admin: boolean;
  is_staff: boolean;
}

/** One product's plan on the account page. */
export interface ProductPlan {
  /** active | expired | suspended | cancelled | null (never had it) */
  status: string | null;
  plan_name: string | null;
  start_date: string | null;
  /** Final date across ALL the customer's active plans for this product. */
  valid_until: string | null;
  /** Each active plan (only when active) — more than one means the customer holds several. */
  plans: { plan_name: string | null; start_date: string | null; expiry_date: string | null }[];
}

export interface MyPlans {
  itl_ai: ProductPlan;
  itl_bridge_ai: ProductPlan;
  is_admin: boolean;
  is_staff: boolean;
}

export const accessService = {
  async plans(): Promise<MyPlans> {
    const { data } = await api.get("/access/plans");
    return data;
  },
  async me(): Promise<MyAccess> {
    const { data } = await api.get("/access/me");
    return data;
  },
};
