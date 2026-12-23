import { Stack } from "@mui/material";

import HighLevelMetrics from "./HighLevelMetrics";
import QuickActions from "./QuickActions";
import ReportOverview from "./ReportOverview";

const SRPReportAside = () => {
  return (
    <Stack
      className="h-full border-l border-grey-740"
      sx={{
        gap: 2
      }}
    >
      <ReportOverview />
      <QuickActions />
      <HighLevelMetrics />
    </Stack>
  );
};

export default SRPReportAside;
