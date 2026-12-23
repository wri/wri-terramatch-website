import { FormControlLabel, Stack, Switch, TextField } from "@mui/material";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useMemo, useState } from "react";

import Button from "@/components/elements/Button/Button";
import Dropdown from "@/components/elements/Inputs/Dropdown/Dropdown";
import Text from "@/components/elements/Text/Text";
import { useFullProject } from "@/connections/Entity";
import {
  isPolygonDataSubmissionOption,
  POLYGON_DATA_SUBMISSION_OPTION_VALUES,
  PolygonDataSubmissionOption
} from "@/constants/polygonHandoff";
import { useNotificationContext } from "@/context/notification.provider";
import { ProjectUpdateAttributes } from "@/generated/v3/entityService/entityServiceSchemas";
import { usePolygonSubmissionStatusLabels } from "@/hooks/translation/usePolygonSubmissionStatusLabels";
import { useRequestComplete } from "@/hooks/useConnectionUpdate";
import ApiSlice from "@/store/apiSlice";
import { OptionValue } from "@/types/common";

type Props = {
  projectUuid: string;
  polygonDataSubmission: PolygonDataSubmissionOption | string | null | undefined;
  readyForBaseline: boolean | undefined;
  onSaved?: () => void;
};

const PolygonHandoffPanel: FC<Props> = ({ projectUuid, polygonDataSubmission, readyForBaseline, onSaved }) => {
  const t = useT();
  const { openNotification } = useNotificationContext();
  const [, { isUpdating, updateFailure, update }] = useFullProject({ id: projectUuid });
  const [isPolygonHandoffNotification, setIsPolygonHandoffNotification] = useState(false);
  const polygonSubmissionStatusLabels = usePolygonSubmissionStatusLabels();

  const options = useMemo(
    () =>
      POLYGON_DATA_SUBMISSION_OPTION_VALUES.map(value => ({
        title: polygonSubmissionStatusLabels[value],
        value
      })),
    [polygonSubmissionStatusLabels]
  );

  const [submission, setSubmission] = useState<string>(polygonDataSubmission ?? "no-polygons-submitted");
  const [baseline, setBaseline] = useState(readyForBaseline === true);
  const [comment, setComment] = useState("");

  const canSetBaseline = submission === "all-polygons-received";

  useEffect(() => {
    setSubmission(polygonDataSubmission ?? "no-polygons-submitted");
    setBaseline(readyForBaseline === true);
  }, [polygonDataSubmission, readyForBaseline]);

  const handleSubmissionChange = useCallback((value: OptionValue[]) => {
    const next = String(value[0] ?? "no-polygons-submitted");
    setSubmission(next);
    if (next !== "all-polygons-received") {
      setBaseline(false);
    }
  }, []);

  const handleSubmit = useCallback(() => {
    const trimmed = comment.trim();
    const submissionValue: PolygonDataSubmissionOption = isPolygonDataSubmissionOption(submission)
      ? submission
      : "no-polygons-submitted";
    const attrs: ProjectUpdateAttributes = {
      polygonDataSubmission: submissionValue,
      readyForBaseline: submissionValue === "all-polygons-received" && baseline,
      ...(trimmed !== "" ? { polygonHandoffComment: trimmed } : {})
    };
    setIsPolygonHandoffNotification(true);
    update(attrs);
    ApiSlice.pruneCache("auditStatuses");
  }, [submission, baseline, comment, update]);

  useRequestComplete(
    isUpdating,
    updateFailure,
    useCallback(
      failure => {
        if (failure == null) {
          if (isPolygonHandoffNotification) {
            setIsPolygonHandoffNotification(false);
            openNotification("success", t("Saved"), t("Polygon handoff updated"));
            setComment("");
            onSaved?.();
          }
        }
      },
      [onSaved, openNotification, t, isPolygonHandoffNotification]
    )
  );

  return (
    <Stack
      className="max-w-xl"
      sx={{
        gap: 3
      }}
    >
      <div>
        <Text variant="text-24-bold" className="mb-1">
          {t("Polygon Handoff")}
        </Text>
        <Text variant="text-14-light" className="mb-4">
          {t("Update polygon submission status and baseline readiness. Changes are recorded in the history below.")}
        </Text>
      </div>
      <Dropdown
        labelVariant="text-16-bold"
        label={t("Polygon Submission Status")}
        options={options}
        value={[submission]}
        onChange={handleSubmissionChange}
      />
      <FormControlLabel
        control={
          <Switch
            checked={baseline}
            onChange={(_, checked) => setBaseline(checked)}
            color="primary"
            disabled={!canSetBaseline}
          />
        }
        label={<Text variant="text-14-semibold">{t("Project Ready for Baseline")}</Text>}
      />
      <TextField
        label={t("Comment (optional)")}
        value={comment}
        onChange={e => setComment(e.target.value)}
        multiline
        minRows={2}
        fullWidth
      />
      <Button variant="primary" onClick={handleSubmit} disabled={isUpdating}>
        {t("Save")}
      </Button>
    </Stack>
  );
};

export default PolygonHandoffPanel;
