import { BooleanInput } from "react-admin";

import RHFSeedingTable, {
  getSeedingTableColumns,
  getSeedsPerKg,
  SeedingEntry
} from "@/components/elements/Inputs/DataTable/RHFSeedingTable";
import RHFSeedingTableInput from "@/components/elements/Inputs/TreeSpeciesInput/RHFSeedingTableInput";
import { addEntryWith } from "@/components/extensive/WizardForm/FormSummaryRow/types";
import SeedingsEntryValue from "@/components/extensive/WizardForm/SeedingsEntryValue";
import { FormFieldFactory } from "@/components/extensive/WizardForm/types";
import { appendTableAnswers, getAnswer } from "@/components/extensive/WizardForm/utils";
import { isNotNull } from "@/utils/array";
import { addValidationWith, arrayValidator } from "@/utils/yup";

export const SeedingsField: FormFieldFactory = {
  addValidation: addValidationWith(arrayValidator),

  renderInput: ({ additionalProps, collection, model }, sharedProps) => {
    if (additionalProps?.capture_count === true) {
      return <RHFSeedingTableInput {...sharedProps} error={sharedProps.error} model={model!} withNumbers />;
    } else {
      return <RHFSeedingTable {...sharedProps} collection={collection ?? ""} captureCount={false} />;
    }
  },

  appendAnswers: ({ label, name, additionalProps }, csv, formValues) => {
    const captureCount = additionalProps?.capture_count === true;
    const headers = getSeedingTableColumns(undefined, captureCount);
    const entries = (formValues[name] ?? []).map((entry: SeedingEntry) =>
      captureCount ? entry : { ...entry, seedsPerKg: getSeedsPerKg(entry) }
    );
    appendTableAnswers(csv, label, headers, entries);
  },

  // The change request tab diffs these entries with isEqual, so the element props must hold only
  // the displayed data rather than the whole form values.
  addFormEntries: addEntryWith((field, formValues, { fieldsProvider }) => {
    const captureCount = field.additionalProps?.capture_count === true;
    const seedings = ((getAnswer(field, formValues, fieldsProvider) ?? []) as SeedingEntry[])
      .filter(isNotNull)
      .map(({ uuid, name, amount, seedsInSample, weightOfSample }) =>
        captureCount ? { name, amount } : { uuid, name, seedsInSample, weightOfSample }
      );
    return seedings.length === 0 ? null : <SeedingsEntryValue {...{ seedings, captureCount }} />;
  }),

  formBuilderAdditionalOptions: ({ getSource }) => (
    <BooleanInput
      source={getSource("additionalProps.capture_count")}
      label="Capture Count"
      helperText="To allow users enter count instead of 'Number of seeds in sample' and 'Weight of sample(Kg)'"
      defaultValue={false}
    />
  ),

  formBuilderDefaults: ({ collection, formModelType }) => ({ collection, model: formModelType })
};
