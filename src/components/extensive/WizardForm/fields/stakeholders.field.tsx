import RHFStakeholdersTable, {
  getStakeholdersTableColumns,
  StakeholderEntry
} from "@/components/elements/Inputs/DataTable/RHFStakeholdersTable";
import { addEntryWith } from "@/components/extensive/WizardForm/FormSummaryRow/types";
import StakeholdersEntryValue from "@/components/extensive/WizardForm/StakeholdersEntryValue";
import { FormFieldFactory } from "@/components/extensive/WizardForm/types";
import { appendTableAnswers } from "@/components/extensive/WizardForm/utils";
import { isNotNull } from "@/utils/array";
import { addValidationWith, arrayValidator } from "@/utils/yup";

export const StakeholdersField: FormFieldFactory = {
  addValidation: addValidationWith(arrayValidator),

  renderInput: (_, sharedProps) => <RHFStakeholdersTable {...sharedProps} />,

  getAnswer: () => undefined,

  appendAnswers: ({ label, name }, csv, formValues) => {
    appendTableAnswers(csv, label, getStakeholdersTableColumns(), formValues[name]);
  },

  // The change request tab diffs these entries with isEqual, so the element props must hold only
  // the displayed data rather than the whole form values.
  addFormEntries: addEntryWith((field, formValues) => {
    const stakeholders = ((formValues[field.name] ?? []) as StakeholderEntry[])
      .filter(isNotNull)
      .map(({ uuid, name, keyRole, description }) => ({ uuid, name, keyRole, description }));
    return stakeholders.length === 0 ? null : <StakeholdersEntryValue stakeholders={stakeholders} />;
  })
};
