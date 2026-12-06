import { useQuery } from "@tanstack/react-query";
import { accessService } from "@/services/access.service";
import { useToken } from "@/hooks/useAuth";

/** What the signed-in user may use: the ITL AI workspace and/or ITL Bridge AI. */
export const useMyAccess = () => {
  const token = useToken();
  return useQuery({
    queryKey: ["access", "me", token],
    queryFn: () => accessService.me(),
    enabled: Boolean(token),
    // Short, so a plan an admin just changed is picked up quickly (and on every tab focus).
    staleTime: 10_000,
    refetchOnWindowFocus: true,
    retry: false,
  });
};

/** The customer's plan for each product (ITL AI workspace, ITL Bridge AI connectors). */
export const useMyPlans = () => {
  const token = useToken();
  return useQuery({
    queryKey: ["access", "plans", token],
    queryFn: () => accessService.plans(),
    enabled: Boolean(token),
    staleTime: 10_000,
    refetchOnWindowFocus: true,
    retry: false,
  });
};
