import { useMyUser } from "@/connections/User";
import { toAnalyticsUserRole } from "@/utils/analytics/userRole";

// The same user_role as the polygon, index and report events.
export const useSideNavUserRole = (): string => {
  const [, { user }] = useMyUser();
  return toAnalyticsUserRole(user?.roles) ?? "project-developer";
};
