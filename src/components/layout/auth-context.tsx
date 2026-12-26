"use client";

import * as React from "react";
import type { UserRecord } from "@/types/frontend";

const AuthContext = React.createContext<UserRecord | null>(null);

export function AuthProvider({
  user,
  children,
}: {
  user: UserRecord;
  children: React.ReactNode;
}) {
  return <AuthContext.Provider value={user}>{children}</AuthContext.Provider>;
}

export function useCurrentUser(): UserRecord {
  const user = React.useContext(AuthContext);
  if (!user) {
    throw new Error("useCurrentUser must be used within AuthProvider.");
  }
  return user;
}
