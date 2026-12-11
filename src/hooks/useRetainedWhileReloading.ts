import { useRef } from "react";

import type { Connected } from "@/types/connection";

export const useRetainedWhileReloading = <Selected>(
  connected: Connected<Selected>,
  props: object
): Connected<Selected> => {
  const queryKey = JSON.stringify(props);
  const lastLoadedRef = useRef<{ queryKey: string; selected: Selected } | null>(null);
  if (connected[0]) lastLoadedRef.current = { queryKey, selected: connected[1] };

  const lastLoaded = lastLoadedRef.current;
  return !connected[0] && lastLoaded != null && lastLoaded.queryKey === queryKey
    ? [true, lastLoaded.selected]
    : connected;
};
