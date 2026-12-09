import { Box, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { Popover } from "@worldresources/wri-design-systems";
import { FC } from "react";

import { InfoIcon } from "@/redesignComponents/foundations/Icons";

const SUPPORT_EMAIL = "info@terramatch.org";

type ProjectsScopePopoverProps = {
  totalProjects: number;
};

/**
 * Explains that the organization metrics aggregate every project, and where to find project-level metrics.
 * A popover rather than a tooltip, so the support email link inside it can be clicked.
 */
const ProjectsScopePopover: FC<ProjectsScopePopoverProps> = ({ totalProjects }) => {
  const t = useT();
  const title = totalProjects === 1 ? t("Across 1 Project") : t("Across {count} Projects", { count: totalProjects });

  return (
    <Popover
      placement="top"
      arrowAlignment="center"
      content={
        <Box>
          <Text textStyle="300-bold" color="neutral.900">
            {title}
          </Text>
          <Text textStyle="300" color="neutral.900">
            {t(
              "Find project level metrics within the individual profile(s) on the My Projects page. If you need access to a project, contact TerraMatch Support at {email}.",
              {
                email: (
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
                    {SUPPORT_EMAIL}
                  </a>
                )
              }
            )}
          </Text>
        </Box>
      }
    >
      <button type="button" className="inline-flex items-center" aria-label={t("Projects information")}>
        <InfoIcon color="neutral.800" boxSize="0.875rem" />
      </button>
    </Popover>
  );
};

export default ProjectsScopePopover;
