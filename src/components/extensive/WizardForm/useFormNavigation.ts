import { isFunction } from "lodash";
import { SetStateAction, useCallback, useRef } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import { FormFieldsProvider } from "@/context/wizardForm.provider";
import { useRouter } from "@/router/useRouter";
import Log from "@/utils/log";

export const STEP_QUERY_PARAM = "formStepId";
export const SUMMARY_ID = "summary";

type NavigationContext = {
  pathname: string;
  searchParams: URLSearchParams;
  stepIds: string[];
  selectedStepIndex: number;
};

export const useFormNavigation = (fieldsProvider: FormFieldsProvider) => {
  const router = useRouter();

  // Use a ref to store several things to prevent them from causing the useCallback below to
  // recalculate every time the URL changes so that it can be a stable function to pass around
  // in component props.
  const context = useRef<NavigationContext>({} as NavigationContext);
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const currentStepId = searchParams.get(STEP_QUERY_PARAM);
  const stepIds = fieldsProvider.stepIds();
  const selectedStepIndex =
    currentStepId === SUMMARY_ID ? stepIds.length : stepIds.findIndex(stepId => stepId === currentStepId);
  context.current = { pathname, searchParams, stepIds, selectedStepIndex };

  const setSelectedStepIndex = useCallback(
    (value: SetStateAction<number>) => {
      const { stepIds, selectedStepIndex, searchParams, pathname } = context.current;

      const stepIndex = isFunction(value) ? value(selectedStepIndex) : value;
      if (stepIndex === selectedStepIndex) return;

      const params = new URLSearchParams(searchParams);
      if (stepIndex < 0 || stepIndex > stepIds.length) {
        params.delete(STEP_QUERY_PARAM);
      } else {
        params.set(STEP_QUERY_PARAM, stepIndex === stepIds.length ? SUMMARY_ID : stepIds[stepIndex]);
      }

      const path = `${pathname}?${params}`;
      const promise = selectedStepIndex < 0 ? router.replace(path) : router.push(path);
      promise.catch(error => {
        Log.error("Navigating to form step failed", error);
      });
    },
    [router]
  );

  return { selectedStepIndex, setSelectedStepIndex };
};
