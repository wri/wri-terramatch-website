import { Dictionary } from "lodash";

import { resolveTreeSpeciesFormCollection } from "@/components/extensive/WizardForm/fields/tree-species.field";
import { FieldDefinition } from "@/components/extensive/WizardForm/types";
import { FormFieldsProvider } from "@/context/wizardForm.provider";
import { isNotNull } from "@/utils/array";

export type HiddenConditionalData = {
  // Plant collections (e.g. "tree-planted", "seeds", "anr") answered only under hidden questions.
  collections: Set<string>;
  // Linked field keys of questions that are hidden.
  linkedFieldKeys: Set<string>;
};

export const NO_HIDDEN_CONDITIONAL_DATA: HiddenConditionalData = {
  collections: new Set(),
  linkedFieldKeys: new Set()
};

const plantCollection = ({ inputType, collection, linkedFieldKey }: FieldDefinition) => {
  if (inputType === "seedings") return "seeds";
  if (inputType !== "treeSpecies") return undefined;

  const resolved = resolveTreeSpeciesFormCollection(collection, linkedFieldKey);
  return resolved === "" ? undefined : resolved;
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

  const visibleCollections = new Set(visible.map(plantCollection).filter(isNotNull));
  const visibleKeys = new Set(visible.map(({ linkedFieldKey }) => linkedFieldKey).filter(isNotNull));
  return {
    collections: new Set(
      hidden
        .map(plantCollection)
        .filter(isNotNull)
        .filter(collection => !visibleCollections.has(collection))
    ),
    linkedFieldKeys: new Set(
      hidden
        .map(({ linkedFieldKey }) => linkedFieldKey)
        .filter(isNotNull)
        .filter(key => !visibleKeys.has(key))
    )
  };
};
