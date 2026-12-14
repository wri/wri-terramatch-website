import { isBoolean } from "lodash";
import * as yup from "yup";

import ConditionalAdditionalOptions from "@/admin/modules/form/components/FormBuilder/AdditionalOptions/ConditionalAdditionalOptions";
import ConditionalInput from "@/components/elements/Inputs/ConditionalInput/ConditionalInput";
import { getFormEntries } from "@/components/extensive/WizardForm/FormSummaryRow/getFormEntries";
import { FormFieldFactory } from "@/components/extensive/WizardForm/types";
import {
  addFieldValidation,
  appendAnswersAsCSVRow,
  childIdsWithCondition,
  getFormattedAnswer
} from "@/components/extensive/WizardForm/utils";
import { applyFieldDefault, isAnswered, normalizedFormFieldData } from "@/helpers/customForms";
import { isNotNull } from "@/utils/array";
import { booleanValidator } from "@/utils/yup";

export const ConditionalField: FormFieldFactory = {
  addValidation: (validations, field, t, framework, fieldsProvider) => {
    validations[field.name] = booleanValidator();
    for (const childId of fieldsProvider.childNames(field.name)) {
      const child = fieldsProvider.fieldByName(childId);
      if (child == null) continue;

      addFieldValidation(validations, fieldsProvider, child.name, t, framework);
      validations[child.name] = validations[child.name].when(field.name, {
        is: child.showOnParentCondition === true,
        then: schema => schema,
        otherwise: () => yup.mixed().nullable()
      });
    }
  },

  renderInput: ({ name }, sharedProps) => <ConditionalInput {...sharedProps} fieldId={name} id={name} inputId={name} />,

  appendAnswers: (field, csv, formValues, fieldsProvider) => {
    csv.pushRow([field.label, getFormattedAnswer(field, formValues, fieldsProvider)]);
    fieldsProvider
      .childNames(field.name)
      .map(fieldsProvider.fieldByName)
      .filter(isNotNull)
      .filter(({ showOnParentCondition }) => showOnParentCondition === formValues[field.name])
      .forEach(child => {
        appendAnswersAsCSVRow(csv, child, formValues, fieldsProvider);
      });
  },

  defaultValue: ({ name }, formValues, fieldsProvider) => {
    const children = fieldsProvider.childNames(name).map(fieldsProvider.fieldByName).filter(isNotNull);
    const values = children.reduce((values, child) => applyFieldDefault(child, values, fieldsProvider), formValues);

    // if we have an explicit value set, leave it be.
    if (isBoolean(values[name])) return values;

    // otherwise, default to false unless one of the children has been answered.
    return { ...values, [name]: children.some(child => isAnswered(values[child.name])) };
  },

  normalizeValue: ({ name }, formValues, fieldsProvider) =>
    fieldsProvider
      .childNames(name)
      .map(fieldsProvider.fieldByName)
      .filter(isNotNull)
      .reduce((values, child) => normalizedFormFieldData(values, child, fieldsProvider), formValues),

  formBuilderAdditionalOptions: ({ linkedFieldsData, getSource, onDeleteQuestion }) => (
    <ConditionalAdditionalOptions {...{ linkedFieldsData, getSource, onDeleteQuestion }} />
  ),

  addFormEntries: (entries, field, formValues, props) => {
    entries.push({
      name: field.name,
      title: field.label ?? "",
      inputType: field.inputType,
      value: getFormattedAnswer(field, formValues, props.fieldsProvider)
    });
    entries.push(
      ...getFormEntries(
        props.fieldsProvider,
        { ...props, values: formValues },
        props.t,
        childIdsWithCondition(field.name, formValues[field.name], props.fieldsProvider)
      )
    );
  }
};
