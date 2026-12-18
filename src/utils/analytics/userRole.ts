import { selectMe } from "@/connections/User";
import ApiSlice from "@/store/apiSlice";

const PROJECT_DEVELOPER_ROLE = "project-developer";

/**
 * The GA4 `user_role` of an account: "admin" for any admin role, otherwise "project-developer" or the account's own
 * role code (for example "project-manager"). Undefined when the account has no role.
 */
export const toAnalyticsUserRole = (roles: string[] | undefined): string | undefined => {
  if (roles == null || roles.length === 0) return undefined;
  if (roles.some(role => role.startsWith("admin"))) return "admin";
  return roles.includes(PROJECT_DEVELOPER_ROLE) ? PROJECT_DEVELOPER_ROLE : roles[0];
};

/** The logged-in account's GA4 `user_role`, read from the store so tracking helpers outside components can send it. */
export const getAnalyticsUserRole = (): string | undefined =>
  // The store is only set up inside the app, not in unit tests or Storybook.
  ApiSlice.redux == null ? undefined : toAnalyticsUserRole(selectMe(ApiSlice.currentState)?.attributes.roles);
