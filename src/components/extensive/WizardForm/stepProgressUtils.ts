import { isPlainObject } from "lodash";

import { FormFieldsProvider } from "@/context/wizardForm.provider";

import { fieldNamesInStepIncludingChildren } from "./feedbackUtils";

const isAnswered = (value: unknown): boolean => {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (isPlainObject(value)) return Object.keys(value as object).length > 0;
  return true;
};

export const isStepStarted = (
  fieldsProvider: FormFieldsProvider,
  stepId: string,
  values: Record<string, unknown> | null | undefined
): boolean =>
  values != null &&
  fieldNamesInStepIncludingChildren(fieldsProvider, stepId).some(fieldName => isAnswered(values[fieldName]));
