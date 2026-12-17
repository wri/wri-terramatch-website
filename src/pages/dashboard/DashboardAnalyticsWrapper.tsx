import { FC, PropsWithChildren, useEffect } from "react";

import { useMyOrg } from "@/connections/Organisation";
import { useMyUser } from "@/connections/User";
import { useOnMount } from "@/hooks/useOnMount";

const HOTJAR_ID = 3357710;
const HOTJAR_SNIPPET_VERSION = 6;

type HotjarWindow = Window & {
  hj?: ((...args: unknown[]) => void) & { q?: unknown[][] };
  _hjSettings?: { hjid: number; hjsv: number };
};

const loadHotjar = () => {
  const hotjarWindow = window as HotjarWindow;
  if (hotjarWindow.hj != null) return;

  // Queue calls until the Hotjar script loads and replaces this function.
  hotjarWindow.hj = (...args: unknown[]) => {
    const hj = hotjarWindow.hj as NonNullable<HotjarWindow["hj"]>;
    (hj.q ??= []).push(args);
  };
  hotjarWindow._hjSettings = { hjid: HOTJAR_ID, hjsv: HOTJAR_SNIPPET_VERSION };

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://static.hotjar.com/c/hotjar-${HOTJAR_ID}.js?sv=${HOTJAR_SNIPPET_VERSION}`;
  document.head.appendChild(script);
};

const DashboardAnalyticsWrapper: FC<PropsWithChildren> = ({ children }) => {
  const [, { user }] = useMyUser();
  const [, { organisation }] = useMyOrg();

  useOnMount(loadHotjar);

  useEffect(() => {
    if (user == null) return;

    (window as HotjarWindow).hj?.("identify", user.uuid ?? null, {
      first_name: user.firstName ?? "",
      last_name: user.lastName ?? "",
      full_name: user.fullName ?? "",
      role: user.roles.join(","),
      email_address: user.emailAddress ?? "",
      locale: user.locale ?? "",
      organisation_name: organisation?.name ?? "",
      frameworks: user.frameworks?.map(({ slug }) => slug) ?? []
    });
  }, [user, organisation]);

  return <>{children}</>;
};

export default DashboardAnalyticsWrapper;
