import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import ActionStatusTag from "@/redesignComponents/actions/Tags/ActionStatusTag/ActionStatusTag";
import { CheckApprovedIcon, InformationRequiredIcon, RejectedIcon } from "@/redesignComponents/foundations/Icons";

import { TreeSpeciesUploadError, TreeSpeciesUploadErrorSeverity } from "./treeSpeciesUpload.utils";

const SEVERITY_TAG_COLORS: Record<TreeSpeciesUploadErrorSeverity, { bg: string; color: string }> = {
  "saved-for-review": { bg: "warning.100", color: "warning.900" },
  "not-saved": { bg: "error.100", color: "error.900" }
};

type ErrorItemProps = {
  error: TreeSpeciesUploadError;
};

const ErrorItem: FC<ErrorItemProps> = ({ error: { title, description, severity } }) => {
  const t = useT();
  const savedForReview = severity === "saved-for-review";

  return (
    <Flex gap={2} alignItems="flex-start" w="full">
      <Box pt={1} flexShrink={0}>
        {savedForReview ? (
          <InformationRequiredIcon boxSize={3} color="warning.500" />
        ) : (
          <RejectedIcon boxSize={3} color="error.500" />
        )}
      </Box>
      <Flex direction="column" gap={0.5} flex={1} minW={0}>
        <Flex gap={2} alignItems="center" wrap="wrap">
          <Text textStyle="300" color="neutral.900">
            {title}
          </Text>
          <Box bg={SEVERITY_TAG_COLORS[severity].bg} px={1} py={0.5} rounded="sm">
            <Text textStyle="200-bold" color={SEVERITY_TAG_COLORS[severity].color}>
              {savedForReview ? t("Saved for review") : t("Not saved")}
            </Text>
          </Box>
        </Flex>
        <Text textStyle="200" color="neutral.700">
          {description}
        </Text>
      </Flex>
    </Flex>
  );
};

type TreeSpeciesUploadResultProps = {
  fileName: string;
  errors: TreeSpeciesUploadError[];
  onUploadCorrected: () => void;
};

const TreeSpeciesUploadResult: FC<TreeSpeciesUploadResultProps> = ({ fileName, errors, onUploadCorrected }) => {
  const t = useT();

  if (errors.length === 0) {
    return (
      <Flex direction="column" alignItems="center" gap={2} px={6} py={3} textAlign="center">
        <CheckApprovedIcon boxSize={8} color="success.500" />
        <Text textStyle="600-bold" color="neutral.900" wordBreak="break-word">
          {fileName}
        </Text>
        <Text textStyle="400" color="neutral.900">
          {t("Your tree species counts have been saved to your site reports.")}
        </Text>
      </Flex>
    );
  }

  return (
    <Flex direction="column" gap={3} px={6} py={3}>
      <Flex direction="column" gap={3} py={3}>
        <ActionStatusTag state="attention" label={t("Partially Saved")} />
        <Text textStyle="400" color="neutral.900">
          {t(
            "Your valid tree species counts have been saved to your site reports. Please carefully review any data errors below. You can update your CSV and reupload it, or manually correct species names or numbers within individual site reports."
          )}
        </Text>
        <Flex direction="column" gap={1}>
          <Text textStyle="200-bold" color="neutral.700">
            {t("File uploaded:")}
          </Text>
          <Box as="ul" listStyleType="disc" pl={5}>
            <Text as="li" textStyle="400" color="neutral.900" wordBreak="break-word">
              {fileName}
            </Text>
          </Box>
        </Flex>
      </Flex>
      <Flex direction="column" alignItems="flex-start" gap={2} bg="neutral.200" px={4} py={3} rounded="md">
        <Text textStyle="200-bold" color="neutral.700">
          {t("Details:")}
        </Text>
        <Text textStyle="300" color="neutral.900">
          {t("{count} were found in your CSV", {
            count: (
              <Text as="span" textStyle="300-bold">
                {errors.length === 1 ? t("1 data error") : t("{count} data errors", { count: errors.length })}
              </Text>
            )
          })}
        </Text>
        <Flex direction="column" gap={1.5} w="full">
          {errors.map(error => (
            <ErrorItem key={error.id} error={error} />
          ))}
        </Flex>
        <Button variant="secondary" size="small" onClick={onUploadCorrected}>
          {t("Upload corrected CSV")}
        </Button>
      </Flex>
    </Flex>
  );
};

export default TreeSpeciesUploadResult;
