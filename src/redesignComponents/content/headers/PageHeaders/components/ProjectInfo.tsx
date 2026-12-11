import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback } from "react";
import Twemoji from "react-twemoji";

import { useMyOrg } from "@/connections/Organisation";
import { ProjectFullDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import { useGetExportEntityHandler } from "@/hooks/entity/useGetExportEntityHandler";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import { ProgressTag, ProgressTagProps } from "@/redesignComponents/actions/Tags/ProgressTag/ProgressTag";
import { ChevronRightIcon, DownloadIcon } from "@/redesignComponents/foundations/Icons";
import { useRouter } from "@/router/useRouter";

import DateRange from "./DateRange";
import DescriptionHeader from "./DescriptionHeader";
import OrganisationName from "./OrganisationName";
import SeparatorDot from "./SeparatorDot";

export interface ProjectInfoProps {
  title: string;
  tag: ProgressTagProps;
  organization: string;
  organisationUuid?: string | null;
  country: string;
  countryFlag: string;
  startDate: string;
  endDate: string;
  description?: string;
  project: ProjectFullDto;
}

const ProjectInfo: FC<ProjectInfoProps> = ({
  title,
  tag,
  organization,
  organisationUuid,
  country,
  countryFlag,
  startDate,
  endDate,
  description,
  project
}) => {
  const t = useT();
  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName: "projects",
    entityUUID: project.uuid,
    entityStatus: project.status ?? "draft",
    updateRequestStatus: project.updateRequestStatus,
    feedback: project.feedback,
    useInformationRequiredModal: true
  });
  const { handleExport, loading: exportLoader } = useGetExportEntityHandler("projects", project.uuid);
  const [, myOrg] = useMyOrg();
  const router = useRouter();

  const handleOrganizationNav = useCallback(() => {
    const orgId = myOrg?.organisationId;
    router.push(orgId != null ? `/organization/${orgId}` : "/");
  }, [router, myOrg?.organisationId]);

  const handleEditClick = useCallback(() => handleEdit(), [handleEdit]);

  return (
    <Box gap={2} className="flex flex-col">
      {EditModals}
      <Text
        fontSize="1.75rem"
        lineHeight="2.25rem"
        color="primary.900"
        fontWeight="bold"
        className="flex items-baseline gap-3"
      >
        {title} <ProgressTag {...tag} />
      </Text>
      <Text
        textStyle="400"
        color="neutral.900"
        className="-ml-[0.5rem] flex items-center gap-2 mobile:w-full mobile:max-w-full mobile:overflow-x-auto"
        css={{
          "&::-webkit-scrollbar": { display: "none" },
          "&": { msOverflowStyle: "none", scrollbarWidth: "none" }
        }}
      >
        <OrganisationName
          organisationUuid={organisationUuid}
          name={organization}
          className="-mr-2"
          onClick={handleOrganizationNav}
        />
        <SeparatorDot />
        <Twemoji options={{ className: "h-4 w-4" }}>{countryFlag}</Twemoji>
        <Text textStyle="300" color="primary.900">
          {country}
        </Text>
      </Text>
      <DateRange startDate={startDate} endDate={endDate} />
      {description != null ? (
        <DescriptionHeader
          description={description}
          handleEdit={handleEditClick}
          downloadButtonProps={{
            variant: "secondary",
            size: "small",
            leftIcon: <DownloadIcon />,
            onClick: handleExport,
            loading: exportLoader,
            children: t("Download Project Files")
          }}
          readMoreOnClick={() => router.push(`/project/${project.uuid}?tab=details`)}
        />
      ) : (
        <Flex width="fit-content" gap={2}>
          <Button
            onClick={handleEditClick}
            variant="secondary"
            size="small"
            rightIcon={<ChevronRightIcon />}
            className="mr-3 w-auto"
          >
            {t("Add Project Information")}
          </Button>
          <Button
            variant="secondary"
            size="small"
            leftIcon={<DownloadIcon />}
            onClick={handleExport}
            disabled={exportLoader}
            className="mobile:mt-2"
          >
            {t("Download Project Files")}
          </Button>
        </Flex>
      )}
    </Box>
  );
};

export default ProjectInfo;
