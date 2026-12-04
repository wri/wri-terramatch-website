import { BooleanInput } from "react-admin";
import * as yup from "yup";

import RHFTreeSpeciesInput from "@/components/elements/Inputs/TreeSpeciesInput/RHFTreeSpeciesInput";
import { TreeSpeciesValue } from "@/components/elements/Inputs/TreeSpeciesInput/TreeSpeciesInput";
import PlantTableEntryRenderer from "@/components/extensive/PageElements/PageContent/components/PlantTableEntryRenderer";
import { PlantData } from "@/components/extensive/Tables/TreeSpeciesTable";
import { addEntryWith } from "@/components/extensive/WizardForm/FormSummaryRow/types";
import { FormFieldFactory } from "@/components/extensive/WizardForm/types";
import { getAnswer } from "@/components/extensive/WizardForm/utils";
import { isNotNull } from "@/utils/array";
import { addValidationWith } from "@/utils/yup";

export function resolveTreeSpeciesFormCollection(
  collection: string | null | undefined,
  linkedFieldKey: string | null | undefined
): string {
  if (collection != null && String(collection).trim() !== "") {
    return collection;
  }
  if (linkedFieldKey === "site-rep-rel-anr-tree-species") {
    return "anr";
  }
  if (
    linkedFieldKey === "site-rel-established-tree-species" ||
    linkedFieldKey === "site-rep-rel-established-tree-species"
  ) {
    return "established";
  }
  if (linkedFieldKey === "site-rep-rel-invasive-tree-species") {
    return "invasive";
  }
  return "";
}

export const TreeSpeciesField: FormFieldFactory = {
  addValidation: addValidationWith(({ additionalProps, validation }) => {
    const validator = yup.array(
      additionalProps?.with_numbers === true
        ? yup.object({
            name: yup.string().required(),
            amount: yup.number().min(0).required()
          })
        : yup.object({
            name: yup.string().required()
          })
    );
    return validation?.required === true ? validator.min(1) : validator;
  }),

  renderInput: ({ additionalProps, collection, linkedFieldKey, model }, sharedProps) => (
    <RHFTreeSpeciesInput
      {...sharedProps}
      error={sharedProps.error}
      withNumbers={additionalProps?.with_numbers}
      collection={resolveTreeSpeciesFormCollection(collection, linkedFieldKey)}
      model={model!}
    />
  ),

  normalizeValue: ({ name }, formValues) => {
    if (formValues[name] == null) {
      return { ...formValues, [name]: [] };
    }
    return formValues;
  },

  appendAnswers: (field, csv, formValues, fieldsProvider) => {
    const value = ((getAnswer(field, formValues, fieldsProvider) ?? []) as TreeSpeciesValue[]).filter(isNotNull);
    if (value.length > 0) {
      if (field.additionalProps?.with_numbers === true) {
        csv.pushRow([field.label, "Species name", "Total Trees"]);
        for (const { name, amount } of value) {
          csv.pushRow(["", name, amount]);
        }
      } else {
        csv.pushRow([field.label, "Species name"]);
        for (const { name } of value) {
          csv.pushRow(["", name]);
        }
      }
    }
  },

  // The change request tab diffs these entries with isEqual, so the element props must hold only
  // the displayed data rather than the whole form values.
  addFormEntries: addEntryWith((field, values, { fieldsProvider }) => {
    const plants = ((getAnswer(field, values, fieldsProvider) ?? []) as TreeSpeciesValue[]).map(
      ({ name, amount, taxonId }) =>
        ({
          name,
          amount,
          // The v3 API always returns null, so an undefined taxonId must be null to compare equal.
          taxonId: taxonId ?? null
        } as PlantData)
    );
    const tableType = field.additionalProps?.with_numbers !== true ? "noCount" : "noGoal";
    return plants.length === 0 ? null : <PlantTableEntryRenderer {...{ tableType, plants }} />;
  }),

  formBuilderAdditionalOptions: ({ getSource }) => (
    <BooleanInput
      source={getSource("additionalProps.with_numbers")}
      label="Has Count"
      helperText="To allow users enter count for each tree species record."
      defaultValue={false}
    />
  ),

  formBuilderDefaults: ({ collection, formModelType }) => ({ collection, model: formModelType })
};
