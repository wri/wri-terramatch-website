import { uniq } from "lodash";
import * as yup from "yup";

import FinancialIndicatorsAdditionalOptions from "@/admin/modules/form/components/FormBuilder/AdditionalOptions/FinancialIndicatorsAdditionalOptions";
import RHFFinancialIndicatorsDataTable from "@/components/elements/Inputs/FinancialTableInput/RHFFinancialIndicatorTable";
import {
  FinancialIndicator,
  getFinancialQuestionGroups,
  hasRequiredDocumentationFiles
} from "@/components/elements/Inputs/FinancialTableInput/types";
import FinancialIndicatorsEntryValue, {
  FINANCIAL_TABLE_GROUPS,
  FinancialTableGroup,
  getDocumentationEntries
} from "@/components/extensive/WizardForm/FinancialIndicatorsEntryValue";
import { FormFieldFactory } from "@/components/extensive/WizardForm/types";
import { isNotNull } from "@/utils/array";
import { addValidationWith, arrayValidator } from "@/utils/yup";

export const FinancialIndicatorsField: FormFieldFactory = {
  addValidation: addValidationWith(field => {
    const { validation, collection } = field;
    if (!getFinancialQuestionGroups(collection).groups.includes("documentation")) return arrayValidator(field);

    return yup.array().test("required-documentation", function (value) {
      // Documentation is only mandatory when the form question itself is marked required.
      if (validation?.required !== true) return true;

      if (!Array.isArray(value) || value.length === 0) {
        return this.createError({
          message: "At least one document upload is required. Please upload at least one supporting document."
        });
      }

      const documentationEntries = value.filter(
        (item: { uuid?: string; collection?: string }) =>
          // Don't require documentation until the server has been notified about the entry and it has
          // a valid UUID. It's not possible to upload documentation to an entry that doesn't have
          // a UUID.
          item.uuid != null && item.collection === "description-documents"
      );

      if (documentationEntries.length === 0) {
        return this.createError({
          message: "At least one document upload is required. Please upload at least one supporting document."
        });
      }

      const missingYears = documentationEntries
        .filter(
          (entry: { documentation?: { uuid?: string | null; uploadState?: { error?: string | null } }[] }) =>
            !hasRequiredDocumentationFiles(entry.documentation)
        )
        .map((entry: { year?: number | string }) => entry.year)
        .filter((year): year is number | string => year != null);

      if (missingYears.length > 0) {
        return this.createError({
          message: `Document upload is required for years ${missingYears.join(
            ", "
          )}. Please upload at least one supporting document for each year.`
        });
      }

      return true;
    });
  }),

  renderInput: ({ years, collection }, sharedProps) => (
    <RHFFinancialIndicatorsDataTable {...sharedProps} years={years ?? undefined} collection={collection ?? undefined} />
  ),

  getAnswer: () => undefined,

  appendAnswers: () => undefined,

  addFormEntries: (entries, field, formValues, { t, record, type, orgDetails }) => {
    const values = formValues[field.name];
    if (!Array.isArray(values) || values.length === 0) return;

    const indicators = values as FinancialIndicator[];
    const presentCollections = new Set(indicators.map(({ collection }) => collection));
    const { groups: questionGroups, isLegacy } = getFinancialQuestionGroups(field.collection);
    // Revenue records belong to both the profit and revenue groups, so a group only shows when it was
    // selected on the question.
    const groups = (Object.keys(FINANCIAL_TABLE_GROUPS) as FinancialTableGroup[]).filter(
      group =>
        questionGroups.includes(group) &&
        FINANCIAL_TABLE_GROUPS[group].some(collection => presentCollections.has(collection))
    );
    const documentation = questionGroups.includes("documentation") ? getDocumentationEntries(indicators) : [];
    const years = field.years ?? uniq(indicators.map(({ year }) => year).filter(isNotNull)).sort((a, b) => a - b);
    const hasContent = (groups.length > 0 && years.length > 0) || documentation.length > 0;

    entries.push({
      name: field.name,
      title: field.label,
      inputType: field.inputType,
      value: hasContent ? (
        <FinancialIndicatorsEntryValue
          indicators={indicators}
          years={years}
          groups={groups}
          documentation={documentation}
          showTitles={isLegacy}
          currencyCode={(type === "financial-reports" ? record?.currency : null) ?? orgDetails?.currency ?? undefined}
        />
      ) : (
        t("Answer Not Provided")
      )
    });
  },

  formBuilderAdditionalOptions: ({ field, selectRef, getSource }) => (
    <FinancialIndicatorsAdditionalOptions {...{ selectRef, getSource }} collection={field.collection} />
  ),

  formBuilderDefaults: ({ collection }) => ({ collection })
};
