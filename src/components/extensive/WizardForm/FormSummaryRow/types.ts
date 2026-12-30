import { Dictionary } from "lodash";

import { FormSummaryRowProps } from "@/components/extensive/WizardForm/FormSummaryRow/index";
import { FieldDefinition, FieldInputType, GetEntryValueProps } from "@/components/extensive/WizardForm/types";
import { Entity } from "@/types/common";

export const EMPTY_ANSWER_TEXT = "–";

export type FormEntry = {
  name?: string;
  title?: string;
  inputType: FieldInputType;
  value: any;
  // Compared instead of `value` by the change request diff when the rendered value is not a stable identity.
  compareValue?: unknown;
};

type EntryFactory = (field: FieldDefinition, formValues: Dictionary<any>, additional: GetEntryValueProps) => any;

export const addEntryWith =
  (factory: EntryFactory) =>
  (entries: FormEntry[], field: FieldDefinition, formValues: Dictionary<any>, additional: GetEntryValueProps) => {
    entries.push({
      name: field.name,
      title: field.label ?? "",
      inputType: field.inputType,
      value: factory(field, formValues, additional)
    });
  };

export type GetFormEntriesProps = Omit<FormSummaryRowProps, "index" | "onEdit" | "formUuid"> & {
  entity?: Entity;
};
