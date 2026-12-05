import { Stack } from "@mui/material";
import { FC } from "react";

import { EntityName } from "@/types/common";

import { HiddenConditionalData, NO_HIDDEN_CONDITIONAL_DATA } from "../../hiddenConditionalData";
import HighLevelMetrics from "./HighLevelMetrics";
import ReportQuickActions from "./QuickActions";
import ReportOverview from "./ReportOverview";

type ReportInformationAsideProps = {
  type: EntityName;
  parent?: { label: string; source: string };
  hiddenData?: HiddenConditionalData;
};

const ReportInformationAside: FC<ReportInformationAsideProps> = ({
  type,
  parent,
  hiddenData = NO_HIDDEN_CONDITIONAL_DATA
}) => {
  return (
    <Stack gap={2}>
      <ReportOverview parent={parent} />

      {type !== "financial-reports" && (
        <>
          <ReportQuickActions type={type} />
          {type !== "disturbance-reports" && type !== "srp-reports" && <HighLevelMetrics hiddenData={hiddenData} />}
        </>
      )}
    </Stack>
  );
};

export default ReportInformationAside;
