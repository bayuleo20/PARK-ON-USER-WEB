"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as AntApp, ConfigProvider } from "antd";
import idID from "antd/locale/id_ID";
import dayjs from "dayjs";
import "dayjs/locale/id";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { ApiError } from "@/api/client";
import { themeFor } from "@/lib/theme";

dayjs.locale("id");

const DARK = "(prefers-color-scheme: dark)";

function subscribeDark(cb: () => void) {
  const m = window.matchMedia(DARK);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            // Jangan ulangi error yang pasti sama (4xx).
            retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
          },
        },
      }),
  );

  // Terang atau gelap mengikuti pengaturan HP.
  const dark = useSyncExternalStore(subscribeDark, () => window.matchMedia(DARK).matches, () => false);

  return (
    <ConfigProvider locale={idID} theme={themeFor(dark)}>
      <AntApp>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  );
}
