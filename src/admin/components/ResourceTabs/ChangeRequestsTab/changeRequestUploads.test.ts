import { FieldDefinition } from "@/components/extensive/WizardForm/types";
import { FormFieldsProvider } from "@/context/wizardForm.provider";

import { withoutChangeRequestUploads } from "./changeRequestUploads";

const FIELDS: FieldDefinition[] = [
  { name: "budget", label: "Budget", inputType: "file", multiChoice: false },
  { name: "photos", label: "Photos", inputType: "file", multiChoice: true },
  { name: "hasDocuments", label: "Has documents", inputType: "conditional" },
  { name: "documents", label: "Documents", inputType: "file", multiChoice: true },
  { name: "notes", label: "Notes", inputType: "long-text" }
];

// Built by hand: the local steps provider pulls in the connections layer, which doesn't load in isolation.
const fieldsProvider: FormFieldsProvider = {
  stepIds: () => ["step"],
  step: id => ({ id }),
  fieldNames: () => ["budget", "photos", "hasDocuments", "notes"],
  fieldByName: name => FIELDS.find(field => field.name === name),
  fieldByKey: () => undefined,
  childNames: name => (name === "hasDocuments" ? ["documents"] : []),
  feedbackRequired: () => false
};

const existing = (uuid: string) => ({ uuid, fileName: `${uuid}.png` });
const uploaded = (uuid: string) => ({ ...existing(uuid), uploadState: { isSuccess: true, isLoading: false } });

describe("withoutChangeRequestUploads", () => {
  it("removes the files uploaded during the change request from the current answers", () => {
    const current = {
      budget: existing("new-budget"),
      photos: [existing("old-photo"), existing("new-photo")],
      documents: [existing("new-document")],
      notes: "Same notes"
    };
    const changed = {
      budget: uploaded("new-budget"),
      photos: [existing("old-photo"), uploaded("new-photo")],
      documents: [uploaded("new-document")],
      notes: "Same notes"
    };

    expect(withoutChangeRequestUploads(fieldsProvider, current, changed)).toEqual({
      budget: null,
      photos: [existing("old-photo")],
      documents: [],
      notes: "Same notes"
    });
  });

  it("keeps the current files when the change request has no uploads", () => {
    const current = { budget: existing("budget"), photos: [existing("photo")] };
    const changed = { budget: existing("budget"), photos: [] };

    expect(withoutChangeRequestUploads(fieldsProvider, current, changed)).toBe(current);
  });

  it("returns the current answers when there is no change request content", () => {
    const current = { photos: [existing("photo")] };

    expect(withoutChangeRequestUploads(fieldsProvider, current, undefined)).toBe(current);
  });
});
