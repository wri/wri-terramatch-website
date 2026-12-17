import { Stack } from "@mui/material";

import HighLevelMetrics from "./HighLevelMetrics";
import SiteQuickActions from "./QuickActions";
import SiteOverview from "./SiteOverview";

const SiteInformationAside = () => {
  return (
    <Stack
      className="h-full border-l border-grey-740"
      sx={{
        gap: 2
      }}
    >
      <SiteOverview />
      <SiteQuickActions />
      <HighLevelMetrics />
    </Stack>
  );
};

export default SiteInformationAside;
