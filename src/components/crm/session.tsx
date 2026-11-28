import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";
// Capture the official link intent before the auth SDK consumes the hash.
const initialType =
  typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.hash.slice(1)).get("type");
export const hasRecoveryIntent = () => initialType === "recovery" || initialType === "invite";
export const SessionContext = createContext<{
  user: User | null;
  ready: boolean;
  recovery: boolean;
}>({ user: null, ready: false, recovery: false });
export const useSession = () => useContext(SessionContext);
