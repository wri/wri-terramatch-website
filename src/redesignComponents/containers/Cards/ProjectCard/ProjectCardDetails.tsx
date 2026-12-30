import { Box, Flex, Text } from "@chakra-ui/react";
import { FC } from "react";
import Twemoji from "react-twemoji";

import { useGadmOptions } from "@/connections/Gadm";
import { useReportingFramework } from "@/connections/ReportingFramework";
import { ProjectMetaDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { countryCodeToFlag } from "@/redesignComponents/content/headers/PageHeaders/ProjectHeader/projectHeader.utils";
import { OrganizationIcon, ProgrammeIcon } from "@/redesignComponents/foundations/Icons";
import EllipsisDivider from "@/redesignComponents/miscellaneous/Dividers/EllipsisDivider";
import { formatOptionsList } from "@/utils/options";

export type ProjectCardDetailsProps = Pick<ProjectMetaDto, "organisationName" | "frameworkKey" | "level0Project">;

/** The organisation, programme and country of a project, separated by dividers. */
const ProjectCardDetails: FC<ProjectCardDetailsProps> = ({ organisationName, frameworkKey, level0Project }) => {
  const countryOptions = useGadmOptions({ level: 0 });
  const [, { data: reportingFramework }] = useReportingFramework({ frameworkKey: frameworkKey ?? undefined });
  const countryFlag = countryCodeToFlag(level0Project);

  return (
    <Flex alignItems="center" columnGap={2} flexWrap="wrap">
      <Flex alignItems="flex-start" gap={1}>
        <OrganizationIcon boxSize="0.75rem" flexShrink={0} marginTop={1} color="primary.900" />
        <Text textStyle="300" color="primary.900">
          {organisationName ?? "-"}
        </Text>
      </Flex>
      <EllipsisDivider color="primary.900" />
      <Flex alignItems="flex-start" gap={1}>
        <ProgrammeIcon boxSize="0.75rem" flexShrink={0} marginTop={1} color="primary.900" />
        <Text textStyle="300" color="primary.900">
          {reportingFramework?.name ?? "-"}
        </Text>
      </Flex>
      <EllipsisDivider color="primary.900" />
      <Flex alignItems="flex-start" gap={1}>
        {countryFlag !== "" && (
          <Box flexShrink={0} marginTop={1}>
            <Twemoji options={{ className: "h-3 w-3" }}>{countryFlag}</Twemoji>
          </Box>
        )}
        <Text textStyle="300" color="primary.900">
          {formatOptionsList(countryOptions ?? [], level0Project ?? [])}
        </Text>
      </Flex>
    </Flex>
  );
};

export default ProjectCardDetails;
