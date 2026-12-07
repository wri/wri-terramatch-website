import { FieldDefinition } from "@/components/extensive/WizardForm/types";
import { FormFieldsProvider } from "@/context/wizardForm.provider";

import { getHiddenConditionalData, trackingCollectionKey } from "./hiddenConditionalData";

type TestField = FieldDefinition & { children?: FieldDefinition[] };
type TestStep = { id: string; fields: TestField[] };

// A minimal stand-in for createLocalStepsProvider, which can't be imported here without pulling in
// the API store.
const createProvider = (steps: TestStep[]): FormFieldsProvider => {
  const topLevel = steps.flatMap(({ fields }) => fields);
  const fields = new Map(
    topLevel.flatMap(({ children, ...field }) => [field, ...(children ?? [])]).map(field => [field.name, field])
  );
  return {
    stepIds: () => steps.map(({ id }) => id),
    step: () => undefined,
    fieldNames: stepId => steps.find(({ id }) => id === stepId)?.fields.map(({ name }) => name) ?? [],
    fieldByName: name => fields.get(name),
    fieldByKey: () => undefined,
    childNames: name => topLevel.find(field => field.name === name)?.children?.map(child => child.name) ?? [],
    feedbackRequired: () => false
  };
};

const STEPS: TestStep[] = [
  {
    id: "trees",
    fields: [
      {
        name: "planted-trees",
        inputType: "conditional",
        label: "Did you plant any trees this quarter?",
        children: [
          {
            name: "tree-species",
            inputType: "treeSpecies",
            label: "Add Tree Species",
            collection: "tree-planted",
            showOnParentCondition: true
          },
          {
            name: "anr-estimate",
            inputType: "number",
            label: "How many trees are regenerating?",
            linkedFieldKey: "site-rep-num-trees-regenerating",
            showOnParentCondition: true
          }
        ]
      },
      {
        name: "direct-seeding",
        inputType: "conditional",
        label: "Did you do direct seeding this quarter?",
        children: [{ name: "seedings", inputType: "seedings", label: "Seeds Planted", showOnParentCondition: true }]
      }
    ]
  },
  {
    id: "workdays",
    fields: [
      {
        name: "planting-workdays",
        inputType: "conditional",
        label: "Did anyone contribute workdays towards planting?",
        children: [
          {
            name: "planting-workdays-paid",
            inputType: "workdays",
            label: "Paid planting workdays",
            collection: "paid-planting",
            showOnParentCondition: true
          }
        ]
      }
    ]
  }
];

const provider = createProvider(STEPS);

describe("getHiddenConditionalData", () => {
  it("hides the answers under conditionals answered No", () => {
    const hidden = getHiddenConditionalData(provider, {
      "planted-trees": false,
      "direct-seeding": true,
      "planting-workdays": false
    });

    expect([...hidden.collections]).toEqual(["tree-planted"]);
    expect([...hidden.trackingCollections]).toEqual([trackingCollectionKey("workdays", "paid-planting")]);
    expect(hidden.linkedFieldKeys.has("site-rep-num-trees-regenerating")).toBe(true);
  });

  it("hides nothing when every conditional is answered Yes", () => {
    const hidden = getHiddenConditionalData(provider, {
      "planted-trees": true,
      "direct-seeding": true,
      "planting-workdays": true
    });

    expect(hidden.collections.size).toBe(0);
    expect(hidden.trackingCollections.size).toBe(0);
    expect(hidden.linkedFieldKeys.size).toBe(0);
  });

  it("keeps a collection that a visible question also uses", () => {
    const visibleTrees: TestStep = {
      id: "more-trees",
      fields: [{ name: "other-tree-species", inputType: "treeSpecies", label: "Trees", collection: "tree-planted" }]
    };
    const hidden = getHiddenConditionalData(createProvider([...STEPS, visibleTrees]), {
      "planted-trees": false
    });

    expect(hidden.collections.has("tree-planted")).toBe(false);
    expect(hidden.collections.has("seeds")).toBe(true);
  });
});
