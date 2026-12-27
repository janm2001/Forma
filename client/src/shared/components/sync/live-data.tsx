import type { ReactNode } from "react";
import { SyncContext, useLiveData } from "../../hooks/use-sync";

export function LiveData({ children }: { children: ReactNode }) {
  return <SyncContext.Provider value={useLiveData()}>{children}</SyncContext.Provider>;
}
