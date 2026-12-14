import { FieldDefinition } from "@/components/extensive/WizardForm/types";
import { FormFieldsProvider } from "@/context/wizardForm.provider";

import { ConditionalField } from "./conditional.field";

// These modules aren't needed to compute default values, and importing them pulls in the API store
// and Mapbox.
jest.mock("@/components/extensive/WizardForm/fields", () => ({
  FormFieldFactories: { "long-text": {}, treeSpecies: {} }
}));
jest.mock("@/components/extensive/WizardForm/utils", () => ({}));
jest.mock("@/components/extensive/WizardForm/FormSummaryRow/getFormEntries", () => ({}));
jest.mock("@/components/elements/Inputs/ConditionalInput/ConditionalInput", () => ({}));
jest.mock("@/admin/modules/form/components/FormBuilder/AdditionalOptions/ConditionalAdditionalOptions", () => ({}));

const CONDITIONAL: FieldDefinition = {
  name: "maintenance",
  inputType: "conditional",
  label: "Have you started maintaining?"
};

const CHILDREN: FieldDefinition[] = [
  {
    name: "maintenance-description",
    inputType: "long-text",
    label: "Describe the maintenance",
    showOnParentCondition: true
  },
  {
    name: "maintenance-species",
    inputType: "treeSpecies",
    label: "Species maintained",
    collection: "tree-planted",
    showOnParentCondition: true
  }
];

const FIELDS = new Map([CONDITIONAL, ...CHILDREN].map(field => [field.name, field]));

const PROVIDER: FormFieldsProvider = {
  stepIds: () => ["step"],
  step: () => undefined,
  fieldNames: () => [CONDITIONAL.name],
  fieldByName: name => FIELDS.get(name),
  fieldByKey: () => undefined,
  childNames: name => (name === CONDITIONAL.name ? CHILDREN.map(({ name }) => name) : []),
  feedbackRequired: () => false
};

const defaultValue = (values: Record<string, unknown>) =>
  ConditionalField.defaultValue?.(CONDITIONAL, values, PROVIDER);

describe("ConditionalField.defaultValue", () => {
  it("defaults to Yes when a child question has a text answer", () => {
    expect(defaultValue({ "maintenance-description": "Weeding" })?.maintenance).toBe(true);
  });

  it("defaults to Yes when a child question has a list answer", () => {
    expect(defaultValue({ "maintenance-species": [{ name: "Acacia", amount: 10 }] })?.maintenance).toBe(true);
  });

  it("defaults to No when the child questions are unanswered", () => {
    expect(defaultValue({ "maintenance-description": "", "maintenance-species": [] })?.maintenance).toBe(false);
  });

  it("keeps an explicit answer", () => {
    const values = { maintenance: false, "maintenance-description": "Weeding" };
    expect(defaultValue(values)).toEqual(values);
  });
});
