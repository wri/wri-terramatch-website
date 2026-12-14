import { AccessorKeyColumnDef, CellContext } from "@tanstack/react-table";
import { useT } from "@transifex/react";
import { Dictionary, isEmpty, isFunction, uniq } from "lodash";
import { useMemo } from "react";
import * as yup from "yup";

import { FormFieldFactories } from "@/components/extensive/WizardForm/fields";
import { Answer, FieldDefinition } from "@/components/extensive/WizardForm/types";
import { loadGadmCodes } from "@/connections/Gadm";
import { getMonthOptions } from "@/constants/options/months";
import { Framework } from "@/context/framework.provider";
import { FormFieldsProvider, useFieldsProvider } from "@/context/wizardForm.provider";
import { FormQuestionOptionDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { SELECT_FILTER_QUESTION } from "@/helpers/customForms";
import { Option, UploadedFile } from "@/types/common";
import { isNotNull, toArray } from "@/utils/array";
import { CSVGenerator } from "@/utils/CsvGeneratorClass";

export const getSchema = (
  fieldsProvider: FormFieldsProvider,
  t: typeof useT,
  framework: Framework = Framework.UNDEFINED,
  fieldIds: string[] = fieldsProvider.stepIds().flatMap(fieldsProvider.fieldNames)
) =>
  yup.object(
    fieldIds.reduce((schema, fieldId) => {
      addFieldValidation(schema, fieldsProvider, fieldId, t, framework);
      return schema;
    }, {} as Dictionary<yup.AnySchema>)
  );

export const addFieldValidation = (
  validations: Dictionary<yup.AnySchema>,
  fieldsProvider: FormFieldsProvider,
  fieldId: string,
  t: typeof useT,
  framework: Framework
) => {
  const field = fieldsProvider.fieldByName(fieldId);
  if (field == null) return undefined;

  FormFieldFactories[field.inputType].addValidation(validations, field, t, framework, fieldsProvider);
  validations[field.name] = (validations[field.name] ?? yup.mixed()).nullable().label(field.label ?? "");

  // .required() has to be added after the .nullable() call above to be functional.
  if (field.validation?.required) {
    // yup.boolean().required() treats `false` as empty, so Yes/No would stay invalid after selecting No.
    if (field.inputType === "boolean" || field.inputType === "conditional") {
      validations[field.name] = validations[field.name].oneOf([true, false], t("This field is required"));
    } else {
      validations[field.name] = validations[field.name].required();
    }
  }
};

export const isDtoOption = (option: FormQuestionOptionDto | Option): option is FormQuestionOptionDto =>
  (option as FormQuestionOptionDto).slug != null;

export const toFormOptionsWithTranslation = (options?: FormQuestionOptionDto[] | Option[] | null, t?: typeof useT) =>
  (options ?? []).map(option =>
    isDtoOption(option)
      ? {
          title: t(option.label),
          value: option.slug,
          meta: {
            image_url: option.imageUrl,
            image: option.thumbUrl == null ? null : { thumb_url: option.thumbUrl }
          }
        }
      : option
  );

export const toFormOptions = (options?: FormQuestionOptionDto[] | Option[] | null) =>
  (options ?? []).map(option =>
    isDtoOption(option)
      ? {
          title: option.label,
          value: option.slug,
          meta: {
            image_url: option.imageUrl,
            image: option.thumbUrl == null ? null : { thumb_url: option.thumbUrl }
          }
        }
      : option
  );

export const getHardcodedOptions = (optionsList: string, t?: typeof useT) => {
  // We currently only support "months" for this feature
  if (optionsList === "months") return getMonthOptions(t);
  return [];
};

export const useFilterFieldName = (linkedFieldKey?: string) => {
  const { fieldByKey } = useFieldsProvider();
  return useMemo(
    () => fieldByKey(SELECT_FILTER_QUESTION[linkedFieldKey ?? ""] ?? "")?.name,
    [fieldByKey, linkedFieldKey]
  );
};

export const childIdsWithCondition = (fieldId: string, condition: boolean, fieldsProvider: FormFieldsProvider) =>
  (
    fieldsProvider
      .childNames(fieldId)
      .map(childId => fieldsProvider.fieldByName(childId))
      .filter(child => child != null && child.showOnParentCondition === condition) as FieldDefinition[]
  ).map(({ name }) => name);

/**
 * Some form answers require data from external sources to be able to display the title associated
 * with the value in the form field (currently just GADM codes). This method goes through the given
 * set of form fields and caches all data that will be needed by synchronous methods like getAnswer()
 */
export const loadExternalAnswerSources = async (
  fieldIds: string[],
  values: Dictionary<any>,
  fieldsProvider: FormFieldsProvider
) => {
  const promises: Promise<unknown>[] = [];
  const inferLevel1ParentCodes = (fieldValue: unknown) =>
    uniq(
      toArray(fieldValue)
        .filter((code): code is string => typeof code === "string")
        .map(code => code.split(".")[0])
        .filter(Boolean)
    );

  for (const fieldId of fieldIds) {
    const field = fieldsProvider.fieldByName(fieldId);
    if (field == null) continue;

    if (field.inputType === "conditional") {
      promises.push(
        loadExternalAnswerSources(
          childIdsWithCondition(fieldId, values[fieldId], fieldsProvider),
          values,
          fieldsProvider
        )
      );
    } else if (field.inputType === "select") {
      if (!field.optionsList?.startsWith("gadm-level-")) continue;

      const level = Number(field.optionsList.slice(-1)) as 0 | 1 | 2;
      if (level === 0) {
        promises.push(loadGadmCodes({ level }));
      } else {
        let parentCodes: string[] = [];
        const filterField = SELECT_FILTER_QUESTION[field.linkedFieldKey ?? ""];
        if (filterField != null) {
          parentCodes = toArray(values?.[fieldsProvider.fieldByKey(filterField)?.name ?? ""] ?? []) as string[];
        }

        if (level === 1) {
          parentCodes = uniq([...parentCodes, ...inferLevel1ParentCodes(values?.[field.name])]);
        }

        if (!isEmpty(parentCodes)) {
          promises.push(loadGadmCodes({ level, parentCodes }));
        }
      }
    }
  }

  await Promise.all(promises);
};

export const getAnswer = (
  field: FieldDefinition,
  values: Dictionary<any>,
  fieldsProvider: FormFieldsProvider
): Answer => {
  const { getAnswer } = FormFieldFactories[field.inputType];
  return getAnswer == null ? (values[field.name] as Answer) : getAnswer(field, values, fieldsProvider);
};

export const getFormattedAnswer = (
  field: FieldDefinition,
  values: Dictionary<any>,
  fieldsProvider: FormFieldsProvider,
  t?: typeof useT
): string | undefined => {
  const answer = getAnswer(field, values, fieldsProvider);

  if (field.inputType === "file") {
    const filtered = toArray(answer as UploadedFile | UploadedFile[]).filter(isNotNull);
    return filtered.length === 0
      ? undefined
      : filtered.map(file => `<a href="${file.url}" target="_blank">${file.fileName}</a>`).join(", ");
  } else if (Array.isArray(answer)) {
    return answer.length > 0 ? answer.join(", ") : undefined;
  } else if (typeof answer === "boolean") {
    return answer ? "Yes" : "No";
  } else if (field.optionsList == "months") {
    return getMonthOptions(t).find(opt => opt.value === answer)?.title;
  } else {
    return answer;
  }
};

export const downloadAnswersCSV = (fieldsProvider: FormFieldsProvider, values: Dictionary<any>) => {
  const csv = new CSVGenerator();
  csv.pushRow(["Question", "Answer"]);
  for (const stepId of fieldsProvider.stepIds()) {
    for (const fieldId of fieldsProvider.fieldNames(stepId)) {
      const field = fieldsProvider.fieldByName(fieldId);
      if (field != null) appendAnswersAsCSVRow(csv, field, values, fieldsProvider);
    }
  }
  csv.download("answers.csv");
};

export const appendTableAnswers = (
  csv: CSVGenerator,
  label: string,
  headers: AccessorKeyColumnDef<any, unknown>[],
  entries: any[]
) => {
  csv.pushRow([label, ...headers.map(h => h.header! as string)]);
  entries.forEach((entry: any) => {
    csv.pushRow(
      Object.values(headers).reduce(
        (row, header) => {
          const value = entry[header.accessorKey];
          const cellValue = isFunction(header.cell)
            ? header.cell({ getValue: () => value } as CellContext<any, unknown>)
            : undefined;
          return [...row, cellValue ?? value];
        },
        [""]
      )
    );
  });
};

export const appendAnswersAsCSVRow = (
  csv: CSVGenerator,
  field: FieldDefinition,
  values: Dictionary<any>,
  fieldsProvider: FormFieldsProvider
) => {
  const { appendAnswers } = FormFieldFactories[field.inputType];
  if (appendAnswers == null) {
    csv.pushRow([field.label, getFormattedAnswer(field, values, fieldsProvider)]);
  } else {
    appendAnswers(field, csv, values, fieldsProvider);
  }
};

export const dataTableEntryValue = (headers: AccessorKeyColumnDef<any>[], field: FieldDefinition, values: any) => {
  const stringValues: string[] = [];
  values?.[field.name]?.forEach((entry: any) => {
    const row: (string | undefined)[] = [];

    Object.values(headers).forEach(h => {
      const value = entry[h.accessorKey];
      //@ts-ignore
      row.push(h.cell?.({ getValue: () => value }) || value);
    });
    stringValues.push(row.join(", "));
  });

  return stringValues.join("<br/>");
};

const SHORT_MONTHS: Record<string, string> = {
  January: "Jan",
  February: "Feb",
  March: "Mar",
  April: "Apr",
  May: "May",
  June: "Jun",
  July: "Jul",
  August: "Aug",
  September: "Sept",
  October: "Oct",
  November: "Nov",
  December: "Dec"
};

export const getShortPeriodLabel = (taskTitle: string, shortMonths: boolean = false) => {
  if (taskTitle == null || taskTitle === "") return "";
  const match = taskTitle.match(/(\S+)\s+-\s+(\S+)\s+(\d{4})$/);
  if (!match) return taskTitle;
  const month = shortMonths ? SHORT_MONTHS[match[2]] ?? match[2] : match[2];
  return `${month} ${match[3]}`;
};

export const getFormHeaderLabel = (entityName: string, taskTitle: string, shortMonths: boolean = false) => {
  if (taskTitle == null || taskTitle === "") return entityName;
  return `${entityName} - ${getShortPeriodLabel(taskTitle, shortMonths)}`;
};
