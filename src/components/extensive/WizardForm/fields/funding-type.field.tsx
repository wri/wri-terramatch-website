import RHFFundingTypeDataTable, {
  getFundingTypeTableColumns
} from "@/components/elements/Inputs/DataTable/RHFFundingTypeDataTable";
import { addEntryWith } from "@/components/extensive/WizardForm/FormSummaryRow/types";
import FundingTypesEntryValue, { FundingTypeEntry } from "@/components/extensive/WizardForm/FundingTypesEntryValue";
import { FormFieldFactory } from "@/components/extensive/WizardForm/types";
import { appendTableAnswers } from "@/components/extensive/WizardForm/utils";
import { addValidationWith, arrayValidator } from "@/utils/yup";

export const FundingTypeField: FormFieldFactory = {
  addValidation: addValidationWith(arrayValidator),

  renderInput: (field, sharedProps) => <RHFFundingTypeDataTable {...sharedProps} />,

  getAnswer: () => undefined,

  appendAnswers: ({ label, name }, csv, formValues) => {
    const headers = getFundingTypeTableColumns();
    appendTableAnswers(csv, label, headers, formValues[name]);
  },

  // The change request tab diffs these entries with isEqual, so the element props must hold only
  // the displayed data rather than the whole form values.
  addFormEntries: addEntryWith((field, formValues, { t, nullText }) => {
    const rows = formValues[field.name];
    if (!Array.isArray(rows) || rows.length === 0) return nullText ?? t("Answer Not Provided");

    const fundingTypes = (rows as FundingTypeEntry[]).map(({ uuid, year, type, source, amount }) => ({
      uuid,
      year,
      type,
      source,
      amount: amount == null ? null : Number(amount)
    }));
    return <FundingTypesEntryValue fundingTypes={fundingTypes} />;
  })
};
