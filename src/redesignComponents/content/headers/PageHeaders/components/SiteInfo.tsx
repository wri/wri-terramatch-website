import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback } from "react";

import { SiteFullDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import { useGetExportEntityHandler } from "@/hooks/entity/useGetExportEntityHandler";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import { DownloadIcon, EditIcon } from "@/redesignComponents/foundations/Icons";
import { useRouter } from "@/router/useRouter";

import DateRange from "./DateRange";
import DescriptionHeader from "./DescriptionHeader";
import OrganisationName from "./OrganisationName";
import SeparatorDot from "./SeparatorDot";

export interface SiteInfoProps {
  site: SiteFullDto;
  organization: string;
  organisationUuid?: string | null;
  projectName: string;
  projectUuid: string;
  startDate: string;
  endDate: string;
  description?: string;
}

const SiteInfo: FC<SiteInfoProps> = ({
  site,
  organization,
  organisationUuid,
  projectName,
  projectUuid,
  startDate,
  endDate,
  description
}) => {
  const t = useT();
  const router = useRouter();
  const { handleExport, loading: exportLoader } = useGetExportEntityHandler("sites", site.uuid);
  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName: "sites",
    entityUUID: site.uuid,
    entityStatus: site.status ?? "draft",
    updateRequestStatus: site.updateRequestStatus,
    feedback: site.feedback,
    useInformationRequiredModal: true
  });

  const handleEditClick = useCallback(() => handleEdit(), [handleEdit]);

  return (
    <Box gap={2} className="flex flex-col mobile:w-full">
      {EditModals}
      <Text
        textStyle="400"
        color="neutral.900"
        className="-ml-[0.5rem] flex items-center gap-2 mobile:w-full mobile:max-w-full mobile:overflow-x-auto"
        css={{
          "&::-webkit-scrollbar": { display: "none" },
          "&": { msOverflowStyle: "none", scrollbarWidth: "none" }
        }}
      >
        <Button
          variant="borderless"
          size="small"
          className="-mr-2 block max-w-[30vw] truncate"
          onClick={() => router.push(`/project/${projectUuid}`)}
        >
          {projectName}
        </Button>
        <SeparatorDot />
        <OrganisationName
          organisationUuid={organisationUuid}
          name={organization}
          className="-ml-2 block max-w-[30vw] truncate"
          onClick={() => router.push(`/my-projects`)}
        />
      </Text>
      <DateRange startDate={startDate} endDate={endDate} />
      {description != null ? (
        <DescriptionHeader
          description={description}
          handleEdit={handleEditClick}
          backgroundColor="neutral.100"
          downloadButtonProps={{
            variant: "secondary",
            size: "small",
            leftIcon: <DownloadIcon />,
            className: "w-auto",
            onClick: handleExport,
            loading: exportLoader,
            children: t("Download Site Files")
          }}
          maxLines={2}
          readMoreOnClick={() => router.push(`/site/${site.uuid}?tab=details`)}
          id={site.ppcExternalId?.toString() ?? "-"}
        />
      ) : (
        <>
          <Flex gap={1} className="items-center">
            <Text textStyle="300" color="neutral.900">
              {t("ID:")}
            </Text>
            <Text textStyle="300-bold" color="neutral.900">
              {site.ppcExternalId ?? "-"}
            </Text>
          </Flex>
          <Flex width="fit-content" gap={2}>
            <Button
              variant="secondary"
              size="small"
              leftIcon={<EditIcon />}
              className="w-auto"
              onClick={handleEditClick}
            >
              {t("Edit")}
            </Button>
            <Button
              variant="secondary"
              size="small"
              leftIcon={<DownloadIcon />}
              className="w-auto"
              onClick={handleExport}
              loading={exportLoader}
            >
              {t("Download Site Files")}
            </Button>
          </Flex>
        </>
      )}
    </Box>
  );
};

export default SiteInfo;
