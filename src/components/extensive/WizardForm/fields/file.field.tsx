import { camelCase, Dictionary, mapKeys, toArray } from "lodash";
import { BooleanInput } from "react-admin";
import * as yup from "yup";

import RHFFileInput from "@/components/elements/Inputs/FileInput/RHFFileInput";
import { FormFieldFactory } from "@/components/extensive/WizardForm/types";
import { getAnswer, getFormattedAnswer } from "@/components/extensive/WizardForm/utils";
import { FileType, UploadedFile } from "@/types/common";
import { isNotNull } from "@/utils/array";
import { addValidationWith } from "@/utils/yup";

/** Collections validated as general-documents (max 5MB, standard file types) */
const isGeneralDocumentCollection = (c: string | null | undefined): boolean =>
  c === "management_accounts_upload" || c === "consortium_partnership_agreements";

const GENERAL_DOCUMENTS_MAX_MB = 5;
const DEFAULT_MAX_FILE_SIZE_MB = 10;
const BYTES_PER_MB = 1024 * 1024;

/** Change requests saved before the v3 forms migration hold their media in the v2 API's snake_case shape. */
const fromLegacyShape = (file: Dictionary<unknown> | null) =>
  file?.file_name == null ? file : mapKeys(file, (_, key) => camelCase(key));

export const FileField: FormFieldFactory = {
  addValidation: addValidationWith(({ validation, multiChoice }) => {
    if (multiChoice) {
      const validator = yup.array();
      return validation?.required === true ? validator.min(1) : validator;
    } else {
      return yup.object();
    }
  }),

  renderInput: ({ additionalProps, collection, maxFileSize: maxFileSizeBytes, multiChoice, model }, sharedProps) => {
    const isGeneralDocuments = isGeneralDocumentCollection(collection);
    // The API returns maxFileSize in bytes; RHFFileInput works in MB.
    const maxFileSize =
      maxFileSizeBytes != null
        ? maxFileSizeBytes / BYTES_PER_MB
        : additionalProps?.max ?? (isGeneralDocuments ? GENERAL_DOCUMENTS_MAX_MB : DEFAULT_MAX_FILE_SIZE_MB);
    const accept = additionalProps?.accept ?? (isGeneralDocuments ? [FileType.GeneralDocuments] : undefined);

    return (
      <RHFFileInput
        {...sharedProps}
        model={model!}
        isPhotosAndVideo={["photos", "videos"].includes(collection ?? "")}
        allowMultiple={multiChoice}
        collection={collection ?? ""}
        accept={accept}
        maxFileSize={maxFileSize}
        showPrivateCheckbox={additionalProps?.with_private_checkbox}
      />
    );
  },

  getAnswer: ({ name }, formValues) => formValues[name],

  defaultValue: ({ name }, formValues) => {
    const answer = formValues[name];
    if (answer == null) return formValues;
    return { ...formValues, [name]: Array.isArray(answer) ? answer.map(fromLegacyShape) : fromLegacyShape(answer) };
  },

  addFormEntries: (entries, field, formValues, { fieldsProvider, nullText, t }) => {
    const answer = getAnswer(field, formValues, fieldsProvider) as UploadedFile | UploadedFile[] | null | undefined;
    entries.push({
      name: field.name,
      title: field.label ?? "",
      inputType: field.inputType,
      value: getFormattedAnswer(field, formValues, fieldsProvider) ?? nullText ?? t("Answer Not Provided"),
      // Media is attached to the entity on upload, so only the set of files matters. Stored change request
      // answers can carry a different URL or a legacy shape for the same file.
      compareValue: toArray(answer)
        .filter(isNotNull)
        .map(({ uuid }) => uuid)
        .sort()
    });
  },

  appendAnswers: (field, csv, values, fieldsProvider) => {
    const answer = getAnswer(field, values, fieldsProvider) as UploadedFile | UploadedFile[] | null | undefined;
    const value = (Array.isArray(answer) ? answer : answer ? [answer] : []).filter(isNotNull);
    if (value.length > 0) {
      csv.pushRow([field.label, "FileName", "File Url"]);

      value.forEach(v => {
        csv.pushRow(["", v.fileName ?? "", v.url]);
      });
    }
  },

  formBuilderAdditionalOptions: ({ getSource }) => (
    <BooleanInput
      source={getSource("additionalProps.with_private_checkbox")}
      label="Private or public checkbox"
      helperText="Enable this option to allow project developers to set this file as either private or public."
      defaultValue={false}
    />
  ),

  formBuilderDefaults: ({ collection, multiChoice, formModelType }) => ({
    collection,
    multiChoice: multiChoice ?? undefined,
    model: formModelType
  })
};
