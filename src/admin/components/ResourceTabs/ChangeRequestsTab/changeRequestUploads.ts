import { Dictionary } from "lodash";

import { FormFieldsProvider } from "@/context/wizardForm.provider";
import { UploadedFile } from "@/types/common";
import { isNotNull, toArray } from "@/utils/array";

type FileAnswer = Partial<UploadedFile> | Partial<UploadedFile>[] | null | undefined;

const withChildren = (fieldsProvider: FormFieldsProvider, names: string[]): string[] =>
  names.flatMap(name => [name, ...withChildren(fieldsProvider, fieldsProvider.childNames(name))]);

/**
 * Media is attached to the entity as soon as it's uploaded, so the entity answers already include the files uploaded
 * during a change request. The form stores those files in the change request with their successful upload state,
 * which media loaded from the entity doesn't carry, so they are taken out of the current answers to show up as new.
 */
export const withoutChangeRequestUploads = (
  fieldsProvider: FormFieldsProvider,
  current: Dictionary<unknown>,
  changed?: Dictionary<unknown> | null
) => {
  if (changed == null) return current;

  return fieldsProvider
    .stepIds()
    .flatMap(stepId => withChildren(fieldsProvider, fieldsProvider.fieldNames(stepId)))
    .filter(name => fieldsProvider.fieldByName(name)?.inputType === "file")
    .reduce((values, name) => {
      const uploaded = toArray(changed[name] as FileAnswer)
        .filter(isNotNull)
        .filter(({ uploadState }) => uploadState?.isSuccess === true)
        .map(({ uuid }) => uuid);
      if (uploaded.length === 0) return values;

      const answer = values[name] as FileAnswer;
      const files = toArray(answer)
        .filter(isNotNull)
        .filter(({ uuid }) => !uploaded.includes(uuid));
      return { ...values, [name]: Array.isArray(answer) ? files : files[0] ?? null };
    }, current);
};
