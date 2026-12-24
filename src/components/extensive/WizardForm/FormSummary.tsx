import classNames from "classnames";

import FormSummaryRow from "@/components/extensive/WizardForm/FormSummaryRow";
import FeedbackReviewer from "@/components/extensive/WizardForm/FormSummaryRow/FeedbackReviewer";
import { useFieldsProvider } from "@/context/wizardForm.provider";

import List from "../List/List";

export interface FormSummaryProps {
  values: any;
  onEdit?: (stepIndex: number) => void;
  feedback?: string | null;
  feedbackFieldsOptions?: string[] | null;
  initialValues?: Record<string, unknown>;
  reportSummaryAnalytics?: ReportSummaryAnalyticsProps;
  nullText?: string;
}

export type FormSummaryOptions = {
  title: string;
  subtitle?: string;
  feedbackFieldsOptions?: string[];
};

export type ReportSummaryAnalyticsProps = {
  onFeedbackBannerDisplayed: (sectionName: string, formStepId?: string) => void;
  onAccordionExpanded: (accordionLabel: string) => void;
};

const FormSummary = (props: FormSummaryProps) => {
  const { feedback, feedbackFieldsOptions, reportSummaryAnalytics } = props;
  const stepIds = useFieldsProvider().stepIds();
  const hasFeedback =
    (Array.isArray(feedbackFieldsOptions) && feedbackFieldsOptions.length > 0) ||
    (typeof feedback === "string" && feedback.trim().length > 0);

  return (
    <div className="space-y-6">
      {hasFeedback && (
        <FeedbackReviewer
          feedback={feedback}
          feedbackFieldsOptions={feedbackFieldsOptions ?? null}
          values={props.values}
          reportSummaryAnalytics={reportSummaryAnalytics}
        />
      )}
      <List
        className={classNames("space-y-6", { "space-y-4": hasFeedback })}
        items={stepIds}
        render={(stepId, index) => (
          <FormSummaryRow index={index} stepId={stepId} reportSummaryAnalytics={reportSummaryAnalytics} {...props} />
        )}
      />
    </div>
  );
};

export default FormSummary;
