import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import { SitePolygonLightDto } from "@/generated/v3/researchService/researchServiceSchemas";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import ActionStatusTag from "@/redesignComponents/actions/Tags/ActionStatusTag/ActionStatusTag";
import MappedTag from "@/redesignComponents/actions/Tags/MappedTag/MappedTag";
import ValidationTag from "@/redesignComponents/actions/Tags/ValidationTag/ValidationTag";
import { WarningIcon } from "@/redesignComponents/foundations/Icons";
import {
  mapSitePolygonStatusToMappedTagState,
  mapSiteValidationStatusToTagState
} from "@/utils/mapStatusToTagStateEntity";
import { previewSubmissionStatusAfterEdit } from "@/utils/polygonStatusPreview";

import { usePolygonValidationCriteria } from "../hooks/usePolygonValidationCriteria";
import { getItemSeverity } from "./Modals/validationCriteria";

export type SubmissionValidationTagsProps = {
  polygon?: SitePolygonLightDto;
  treatValidationAsNotStarted?: boolean;
};

const SubmissionValidationTags: FC<SubmissionValidationTagsProps> = ({
  polygon,
  treatValidationAsNotStarted = false
}) => {
  const t = useT();
  const isAdmin = useIsAdmin();
  const { items } = usePolygonValidationCriteria(polygon?.polygonUuid, polygon?.validationStatus);
  const reviewCount = items.filter(item => getItemSeverity(item) === "warning").length;
  const submissionStatus = previewSubmissionStatusAfterEdit(
    polygon?.status ?? null,
    treatValidationAsNotStarted,
    isAdmin
  );
  const validationTagStatus = treatValidationAsNotStarted
    ? ("not-started" as const)
    : mapSiteValidationStatusToTagState(polygon?.validationStatus ?? null);

  return (
    <Flex className="h-fit w-full gap-6">
      <Flex className="items-center gap-1">
        <Text textStyle="200" color="neutral.800">
          {t("Submission:")}
        </Text>
        <MappedTag state={mapSitePolygonStatusToMappedTagState(submissionStatus ?? "draft")} />
      </Flex>
      <Flex className="items-center gap-1">
        <Text textStyle="200" color="neutral.800">
          {t("Validation:")}
        </Text>
        {validationTagStatus === "partially-passed" ? (
          <ActionStatusTag
            state="attention"
            icon={<WarningIcon boxSize={3} color="warning.500" aria-hidden="true" />}
            label={reviewCount > 0 ? t("Needs review · {count}", { count: reviewCount }) : t("Needs review")}
          />
        ) : (
          <ValidationTag status={validationTagStatus} />
        )}
      </Flex>
    </Flex>
  );
};

export default SubmissionValidationTags;
