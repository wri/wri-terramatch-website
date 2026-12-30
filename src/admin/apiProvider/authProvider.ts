import { AuthProvider, UserIdentity } from "react-admin";

import { selectLogin } from "@/connections/Login";
import { loadMyUser } from "@/connections/User";
import { logout } from "@/generated/v3/utils";
import { router } from "@/router/useRouter";
import Log from "@/utils/log";

export type TMUserIdentity = UserIdentity & { roles: string[] };

export const authProvider: AuthProvider = {
  login: async () => {
    Log.error("Admin app does not support direct login");
  },

  checkError: async () => {},

  // when the user navigates, make sure that their credentials are still valid
  checkAuth: async () => {
    const { user, isAdmin } = await loadMyUser();
    if (user == null) throw "No user logged in.";

    if (!isAdmin) throw "Only admins are allowed.";
  },

  // remove local credentials
  logout: async () => {
    const { data } = selectLogin({});
    if (data == null) return;

    // Leave the admin page before the user is cleared. Otherwise, Bootstrap sees a signed-out user on an
    // admin page, and sets the login page to return there, even if the next user is not an admin.
    await logout(router);
    // Already on the login page, so react-admin should not redirect.
    return false;
  },

  getIdentity: async () => {
    const { user } = await loadMyUser();
    if (user == null) throw "No user logged in.";

    return { id: user.uuid, fullName: user.fullName ?? undefined, roles: user.roles } as TMUserIdentity;
  },

  // get the user permissions (optional)
  getPermissions: () => {
    return Promise.resolve();
  }
};
