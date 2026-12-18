import { sortBy, uniq } from "lodash";
import * as yup from "yup";

import FinancialIndicatorsAdditionalOptions from "@/admin/modules/form/components/FormBuilder/AdditionalOptions/FinancialIndicatorsAdditionalOptions";
import RHFFinancialIndicatorsDataTable from "@/components/elements/Inputs/FinancialTableInput/RHFFinancialIndicatorTable";
import {
  FinancialIndicator,
  FinancialQuestionGroup,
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

// The values the developer enters for each year of a financial overview question (the ratios are calculated).
// The table saves 0 for every year that wasn't filled in, so a 0 counts as a missing value.
const REQUIRED_YEAR_COLLECTIONS: Partial<Record<FinancialQuestionGroup, string[]>> = {
  budget: ["budget"],
  "current-ratio": ["current-assets", "current-liabilities"],
  "exchange-rate": ["exchange-rate"],
  profit: ["revenue", "expenses"],
  revenue: ["revenue"]
};

const isYear = (indicator: FinancialIndicator, year: number) => Number(indicator.year) === year;

export const FinancialIndicatorsField: FormFieldFactory = {
  addValidation: addValidationWith(field => {
    const { validation, collection, years } = field;
    const { groups, isLegacy } = getFinancialQuestionGroups(collection);
    // A required financial overview question needs every year selected on the form to be completed.
    const requiredYears = validation?.required === true && !isLegacy ? sortBy(years ?? []) : [];

    if (!groups.includes("documentation")) {
      if (requiredYears.length === 0) return arrayValidator(field);

      const collections = REQUIRED_YEAR_COLLECTIONS[groups[0]] ?? [];
      return yup.array().test("required-years", function (value) {
        const indicators: FinancialIndicator[] = Array.isArray(value) ? value : [];
        const missingYears = requiredYears.filter(year =>
          collections.some(
            collection =>
              !indicators.some(
                indicator =>
                  indicator.collection === collection &&
                  isYear(indicator, year) &&
                  indicator.amount != null &&
                  indicator.amount !== 0
              )
          )
        );
        return missingYears.length === 0
          ? true
          : this.createError({
              message: `Data is required for years ${missingYears.join(", ")}. Please complete each year.`
            });
      });
    }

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

      // Each year selected on a financial overview question needs its own documents.
      if (requiredYears.length > 0) {
        const missingDocumentYears = requiredYears.filter(
          year =>
            !documentationEntries.some(
              (entry: FinancialIndicator) => isYear(entry, year) && hasRequiredDocumentationFiles(entry.documentation)
            )
        );
        return missingDocumentYears.length === 0
          ? true
          : this.createError({
              message: `Document upload is required for years ${missingDocumentYears.join(
                ", "
              )}. Please upload at least one supporting document for each year.`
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
    const years = sortBy(field.years ?? uniq(indicators.map(({ year }) => year).filter(isNotNull)));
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
