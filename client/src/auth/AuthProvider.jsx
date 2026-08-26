import { useCallback, useEffect, useMemo, useState } from "react";
import {
  changeAccountPassword,
  deleteAccount as deleteAccountRequest,
  loginAccount,
  logoutAccount,
  registerAccount,
  restoreSession,
} from "../lib/authApi.js";
import { AuthContext } from "./authContext.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [startupError, setStartupError] = useState(null);

  const loadSession = useCallback(async () => {
    try {
      const restoredUser = await restoreSession();
      setUser(restoredUser);
      setStatus("ready");
    } catch {
      setStartupError(
        "The session service is unavailable. Public pages remain accessible.",
      );
      setStatus("ready");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadSession, 0);
    return () => window.clearTimeout(timer);
  }, [loadSession]);

  const value = useMemo(
    () => ({
      user,
      status,
      startupError,
      async login(credentials) {
        const authenticatedUser = await loginAccount(credentials);
        setUser(authenticatedUser);
        return authenticatedUser;
      },
      async register(credentials) {
        const authenticatedUser = await registerAccount(credentials);
        setUser(authenticatedUser);
        return authenticatedUser;
      },
      async logout() {
        try {
          await logoutAccount();
        } finally {
          setUser(null);
        }
      },
      async changePassword(passwords) {
        const authenticatedUser = await changeAccountPassword(passwords);
        setUser(authenticatedUser);
      },
      async deleteAccount() {
        await deleteAccountRequest();
        setUser(null);
      },
    }),
    [startupError, status, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
