import { useT } from "@transifex/react";
import { useEffect, useRef } from "react";

import { startPolygonJob } from "@/context/polygonActionLock.store";

import {
  closePolygonProgressToast,
  getPolygonBackgroundJobCaption,
  getValidatingJobLabel,
  POLYGON_TOAST_IDS,
  showPolygonBackgroundJobToast
} from "../utils/polygonOperationToasts";

export const usePolygonValidationJob = (isValidationInProgress: boolean, validatingPolygonCount: number) => {
  const t = useT();
  const labelRef = useRef(getValidatingJobLabel(t, validatingPolygonCount));
  labelRef.current = getValidatingJobLabel(t, validatingPolygonCount);

  useEffect(() => {
    if (!isValidationInProgress) return;

    const label = labelRef.current;
    const endJob = startPolygonJob({ tableLabel: label });
    showPolygonBackgroundJobToast(label, POLYGON_TOAST_IDS.validating, getPolygonBackgroundJobCaption(t));
    return () => {
      endJob();
      closePolygonProgressToast(POLYGON_TOAST_IDS.validating);
    };
  }, [isValidationInProgress, t]);
};
