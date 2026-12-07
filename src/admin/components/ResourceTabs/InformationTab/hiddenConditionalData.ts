import { Dictionary } from "lodash";

import { isTrackingType } from "@/components/extensive/TrackingCollapseGrid/types";
import { resolveTreeSpeciesFormCollection } from "@/components/extensive/WizardForm/fields/treeSpeciesCollection";
import { FieldDefinition } from "@/components/extensive/WizardForm/types";
import { FormFieldsProvider } from "@/context/wizardForm.provider";
import { isNotNull } from "@/utils/array";

export type HiddenConditionalData = {
  // Plant collections (e.g. "tree-planted", "seeds", "anr") answered only under hidden questions.
  collections: Set<string>;
  // Tracking collections (e.g. workdays "paid-planting") answered only under hidden questions, keyed
  // with trackingCollectionKey().
  trackingCollections: Set<string>;
  // Linked field keys of questions that are hidden.
  linkedFieldKeys: Set<string>;
};

export const NO_HIDDEN_CONDITIONAL_DATA: HiddenConditionalData = {
  collections: new Set(),
  trackingCollections: new Set(),
  linkedFieldKeys: new Set()
};

export const trackingCollectionKey = (type: string, collection: string) => `${type}:${collection}`;

const plantCollection = ({ inputType, collection, linkedFieldKey }: FieldDefinition) => {
  if (inputType === "seedings") return "seeds";
  if (inputType !== "treeSpecies") return undefined;

  const resolved = resolveTreeSpeciesFormCollection(collection, linkedFieldKey);
  return resolved === "" ? undefined : resolved;
};

const trackingCollection = ({ inputType, collection }: FieldDefinition) =>
  isTrackingType(inputType) && collection != null ? trackingCollectionKey(inputType, collection) : undefined;

const hiddenValues = <T>(
  hidden: FieldDefinition[],
  visible: FieldDefinition[],
  getValue: (field: FieldDefinition) => T | null | undefined
) => {
  const visibleValues = new Set(visible.map(getValue).filter(isNotNull));
  return new Set(
    hidden
      .map(getValue)
      .filter(isNotNull)
      .filter(value => !visibleValues.has(value))
  );
};

/**
 * Finds the questions that are hidden because a parent conditional is answered opposite to the
 * question's showOnParentCondition. Their answers may still be stored on the entity, but must not
 * be displayed or counted. A collection or linked field that is also used by a visible question is
 * not considered hidden.
 */
export const getHiddenConditionalData = (
  fieldsProvider: FormFieldsProvider,
  values: Dictionary<unknown>
): HiddenConditionalData => {
  const hidden: FieldDefinition[] = [];
  const visible: FieldDefinition[] = [];
  const visit = (field: FieldDefinition, isHidden: boolean) => {
    (isHidden ? hidden : visible).push(field);
    for (const child of fieldsProvider.childNames(field.name).map(fieldsProvider.fieldByName).filter(isNotNull)) {
      const childHidden =
        isHidden || (field.inputType === "conditional" && child.showOnParentCondition !== values[field.name]);
      visit(child, childHidden);
    }
  };
  for (const stepId of fieldsProvider.stepIds()) {
    for (const field of fieldsProvider.fieldNames(stepId).map(fieldsProvider.fieldByName).filter(isNotNull)) {
      visit(field, false);
    }
  }

  return {
    collections: hiddenValues(hidden, visible, plantCollection),
    trackingCollections: hiddenValues(hidden, visible, trackingCollection),
    linkedFieldKeys: hiddenValues(hidden, visible, ({ linkedFieldKey }) => linkedFieldKey)
  };
};
