import { FieldDefinition } from "@/components/extensive/WizardForm/types";
import { FormFieldsProvider } from "@/context/wizardForm.provider";

import { FileField } from "./file.field";

// These modules aren't needed to compute default values, and importing them pulls in the API store.
jest.mock("@/components/elements/Inputs/FileInput/RHFFileInput", () => ({}));
jest.mock("@/components/extensive/WizardForm/utils", () => ({}));
jest.mock("react-admin", () => ({}));

const PHOTOS: FieldDefinition = {
  name: "photos",
  inputType: "file",
  label: "Photos and videos",
  collection: "photos",
  multiChoice: true
};

const BUDGET: FieldDefinition = {
  name: "budget",
  inputType: "file",
  label: "Budget",
  collection: "budget"
};

const FIELDS = new Map([PHOTOS, BUDGET].map(field => [field.name, field]));

const PROVIDER: FormFieldsProvider = {
  stepIds: () => ["step"],
  step: () => undefined,
  fieldNames: () => [PHOTOS.name, BUDGET.name],
  fieldByName: name => FIELDS.get(name),
  fieldByKey: () => undefined,
  childNames: () => [],
  feedbackRequired: () => false
};

const LEGACY_PHOTO = {
  uuid: "photo-1",
  url: "https://example.com/photo-1.jpg",
  thumb_url: "https://example.com/photo-1-thumbnail.jpg",
  collection_name: "photos",
  file_name: "photo-1.jpg",
  mime_type: "image/jpeg",
  size: 1024,
  is_public: true,
  created_at: "2023-11-28T18:03:30.000000Z"
};

const PHOTO = {
  uuid: "photo-2",
  url: "https://example.com/photo-2.jpg",
  thumbUrl: "https://example.com/photo-2-thumbnail.jpg",
  collectionName: "photos",
  fileName: "photo-2.jpg",
  mimeType: "image/jpeg",
  size: 2048,
  isPublic: true,
  createdAt: "2026-12-11T18:03:30.000Z",
  uploadState: { isSuccess: true, isLoading: false }
};

const defaultValue = (field: FieldDefinition, values: Record<string, unknown>) =>
  FileField.defaultValue?.(field, values, PROVIDER);

describe("FileField.defaultValue", () => {
  it("converts media stored in the legacy shape", () => {
    expect(defaultValue(PHOTOS, { photos: [LEGACY_PHOTO, PHOTO] })?.photos).toEqual([
      {
        uuid: "photo-1",
        url: "https://example.com/photo-1.jpg",
        thumbUrl: "https://example.com/photo-1-thumbnail.jpg",
        collectionName: "photos",
        fileName: "photo-1.jpg",
        mimeType: "image/jpeg",
        size: 1024,
        isPublic: true,
        createdAt: "2023-11-28T18:03:30.000000Z"
      },
      PHOTO
    ]);
  });

  it("converts a single file stored in the legacy shape", () => {
    expect(defaultValue(BUDGET, { budget: { ...LEGACY_PHOTO, collection_name: "budget" } })?.budget).toMatchObject({
      fileName: "photo-1.jpg",
      collectionName: "budget"
    });
  });

  it("keeps media that is already in the current shape", () => {
    expect(defaultValue(PHOTOS, { photos: [PHOTO] })?.photos[0]).toBe(PHOTO);
  });

  it("leaves unanswered questions alone", () => {
    const values = { notes: "Some notes" };
    expect(defaultValue(PHOTOS, values)).toBe(values);
  });
});
