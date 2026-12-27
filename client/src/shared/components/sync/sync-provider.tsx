"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { LiveData } from "./live-data";

export function SyncProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60000,
            refetchInterval: 300000,
            refetchIntervalInBackground: true,
            refetchOnWindowFocus: true,
            refetchOnReconnect: "always",
            retry: false,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <LiveData>{children}</LiveData>
    </QueryClientProvider>
  );
}
