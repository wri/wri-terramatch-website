import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useState } from "react";

import { useMyUser } from "@/connections/User";
import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";
import CommentInput from "@/redesignComponents/content/Message/CommentInput";
import { WarningIcon } from "@/redesignComponents/foundations/Icons";
import SimpleDivider from "@/redesignComponents/miscellaneous/Dividers/SimpleDivider";
import InlineMessage from "@/redesignComponents/status/InlineMessage/InlineMessage";

import ApprovedProjectArea from "../../site/[uuid]/components/Modals/ApprovePolygon/ApprovedProjectArea";
import { useApprovedProjectAreaStats } from "../../site/[uuid]/components/Modals/ApprovePolygon/useApprovedProjectAreaStats";
import { formatCommentAuthorName } from "../../site/[uuid]/utils/polygonStatusChangeComment";
import type { ApprovableTotals } from "../hooks/useApprovableSelectionTotals";
import type { PendingSelectAllStatusChange } from "../hooks/useSelectAllPolygonActions";

type ApprovableSummaryProps = {
  approvableTotals: ApprovableTotals | undefined;
  selectedCount: number;
};

const ApprovableSummary: FC<ApprovableSummaryProps> = ({ approvableTotals, selectedCount }) => {
  const t = useT();
  if (approvableTotals == null) return <>{t("Counting the polygons that can be approved...")}</>;

  const { count } = approvableTotals;
  if (count === 0) {
    return (
      <>
        {t(
          "None of the {total} selected polygons can be approved. Only polygons pending approval that passed or partially passed validation can be approved.",
          { total: selectedCount }
        )}
      </>
    );
  }
  if (count >= selectedCount) {
    return <>{t("You're about to approve all {count} selected polygons.", { count })}</>;
  }
  return (
    <>
      {t(
        "You're about to approve {count} of the {total} selected polygons. {skipped} will be skipped because they aren't pending approval or didn't pass validation.",
        { count, total: selectedCount, skipped: selectedCount - count }
      )}
    </>
  );
};

type SelectAllStatusConfirmationProps = {
  pendingStatusChange: PendingSelectAllStatusChange | null;
  approvableTotals: ApprovableTotals | undefined;
  projectUuid: string | null;
  onClose: () => void;
  onConfirm: (comment: string) => void;
};

const SelectAllStatusConfirmation: FC<SelectAllStatusConfirmationProps> = ({
  pendingStatusChange,
  approvableTotals,
  projectUuid,
  onClose,
  onConfirm
}) => {
  const t = useT();
  const [, { user }] = useMyUser();
  const [comment, setComment] = useState("");
  const isOpen = pendingStatusChange != null;
  const isApprove = pendingStatusChange?.action === "approve";
  const count = pendingStatusChange?.count ?? 0;
  const authorName = formatCommentAuthorName(user?.firstName, user?.lastName);
  // A comment is optional when approving and required when requesting information, as in the single-page modals.
  const isCommentMissing = !isApprove && comment.trim() === "";
  const hasNothingToApprove = isApprove && (approvableTotals == null || approvableTotals.count === 0);
  const areaStats = useApprovedProjectAreaStats(projectUuid, isOpen && isApprove, approvableTotals?.area);
  const exceedsApprovedAreaLimit = isApprove && areaStats?.exceedsApprovedAreaLimit === true;

  useEffect(() => {
    if (!isOpen) setComment("");
  }, [isOpen]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) onClose();
    },
    [onClose]
  );

  return (
    <ModalConfirmation
      modal={false}
      open={isOpen}
      onOpenChange={handleOpenChange}
      size="large"
      contentPadding={false}
      title={isApprove ? t("Approve polygons?") : t("Request information?")}
      contentLayout="custom"
      content={
        <Flex className="flex-col gap-4">
          <Box px={4} pt={4}>
            {exceedsApprovedAreaLimit && (
              <InlineMessage
                className="mb-4"
                variant="warning"
                size="full-width"
                icon={<WarningIcon />}
                label={t("Warning")}
                caption={t("Approving these polygons will exceed the 125% approved area limit.")}
              />
            )}
            <Text textStyle="400" color="neutral.900">
              {isApprove ? (
                <ApprovableSummary approvableTotals={approvableTotals} selectedCount={count} />
              ) : (
                t("You're about to request additional information for all {count} polygons that match the filters.", {
                  count
                })
              )}
            </Text>
            {isApprove && (
              <>
                <SimpleDivider className="my-4" />
                <ApprovedProjectArea areaStats={areaStats} />
              </>
            )}
          </Box>
          {isApprove ? (
            <Box bg="neutral.200" mb={-0.5}>
              <SimpleDivider />
              <CommentInput
                label={t("Comment")}
                showOptionalLabel={true}
                caption={t("Add a comment about this approval.")}
                name={authorName}
                placeholder={t("Write a message...")}
                value={comment}
                onValueChange={setComment}
                showSendIcon={false}
                showAttachFileIcon={false}
                className="px-4 pt-2 pb-4"
              />
            </Box>
          ) : (
            <Box bg="warning.100">
              <SimpleDivider backgroundColor="warning.300" />
              <Box px={4} pt={2} pb={4}>
                <Flex alignItems="center" gap={0.5}>
                  <Text textStyle="400-bold" color="primary.900">
                    {t("Comment")}
                  </Text>
                  <Text as="span" textStyle="400-bold" color="error.500">
                    *
                  </Text>
                </Flex>
                <Text textStyle="400" color="neutral.900" mb={2}>
                  {t("Add a comment about the information required.")}
                </Text>
                <CommentInput
                  name={authorName}
                  placeholder={t("Describe what needs to be updated or clarified...")}
                  value={comment}
                  onValueChange={setComment}
                  showSendIcon={false}
                  showAttachFileIcon={false}
                />
              </Box>
            </Box>
          )}
        </Flex>
      }
      confirmButton={{
        id: "confirm",
        children: isApprove ? t("Approve") : t("Request Information"),
        disabled: isCommentMissing || hasNothingToApprove,
        onClick: () => onConfirm(comment.trim())
      }}
      footerBorderColor={isApprove ? undefined : "warning.300"}
    />
  );
};

export default SelectAllStatusConfirmation;
