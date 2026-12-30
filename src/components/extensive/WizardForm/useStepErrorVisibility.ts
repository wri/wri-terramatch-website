import { useCallback, useRef, useState } from "react";

import { useValueChanged } from "@/hooks/useValueChanged";

export const useStepErrorVisibility = (stepIds: string[], selectedStepIndex: number, hideUntilVisited: boolean) => {
  const [visitedStepIds, setVisitedStepIds] = useState<string[]>([]);
  const [reviewReached, setReviewReached] = useState(false);
  const previousStepId = useRef<string | undefined>(undefined);
  const selectedStepId = stepIds[selectedStepIndex];

  useValueChanged(selectedStepId, () => {
    const leftStepId = previousStepId.current;
    previousStepId.current = selectedStepId;
    if (leftStepId == null || leftStepId === selectedStepId) return;
    setVisitedStepIds(current => (current.includes(leftStepId) ? current : [...current, leftStepId]));
  });

  useValueChanged(selectedStepIndex, () => {
    if (stepIds.length > 0 && selectedStepIndex === stepIds.length) setReviewReached(true);
  });

  return useCallback(
    (stepId: string) => !hideUntilVisited || reviewReached || visitedStepIds.includes(stepId),
    [hideUntilVisited, reviewReached, visitedStepIds]
  );
};
