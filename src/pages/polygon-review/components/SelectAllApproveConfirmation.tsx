import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useState } from "react";

import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";
import { WarningIcon } from "@/redesignComponents/foundations/Icons";
import SimpleDivider from "@/redesignComponents/miscellaneous/Dividers/SimpleDivider";
import InlineMessage from "@/redesignComponents/status/InlineMessage/InlineMessage";
import { formatPolygonTargetId, trackPolygonApprovalWarningResolved } from "@/utils/polygonAnalytics";

import ApprovalCommentBox from "../../site/[uuid]/components/Modals/ApprovePolygon/ApprovalCommentBox";
import ApprovedProjectArea from "../../site/[uuid]/components/Modals/ApprovePolygon/ApprovedProjectArea";
import { useApprovedProjectAreaStats } from "../../site/[uuid]/components/Modals/ApprovePolygon/useApprovedProjectAreaStats";
import type { ApprovableTotals } from "../hooks/useApprovableSelectionTotals";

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
          { total: selectedCount.toLocaleString() }
        )}
      </>
    );
  }
  if (count >= selectedCount) {
    return <>{t("You're about to approve all {count} selected polygons.", { count: count.toLocaleString() })}</>;
  }
  return (
    <>
      {t(
        "You're about to approve {count} of the {total} selected polygons. {skipped} will be skipped because they aren't pending approval or didn't pass validation.",
        {
          count: count.toLocaleString(),
          total: selectedCount.toLocaleString(),
          skipped: (selectedCount - count).toLocaleString()
        }
      )}
    </>
  );
};

type SelectAllApproveConfirmationProps = {
  open: boolean;
  approvableTotals: ApprovableTotals | undefined;
  selectedCount: number;
  projectUuid: string | null;
  onClose: () => void;
  onConfirm: (comment: string) => void;
};

const trackWarningResolved = (outcome: "proceeded" | "cancelled") =>
  trackPolygonApprovalWarningResolved({ polygonId: formatPolygonTargetId([]), outcome });

const SelectAllApproveConfirmation: FC<SelectAllApproveConfirmationProps> = ({
  open,
  approvableTotals,
  selectedCount,
  projectUuid,
  onClose,
  onConfirm
}) => {
  const t = useT();
  const [comment, setComment] = useState("");
  const areaStats = useApprovedProjectAreaStats(projectUuid, open, approvableTotals?.area);
  const exceedsApprovedAreaLimit = areaStats?.exceedsApprovedAreaLimit === true;

  useEffect(() => {
    if (!open) setComment("");
  }, [open]);

  const handleClose = useCallback(() => {
    if (exceedsApprovedAreaLimit) trackWarningResolved("cancelled");
    onClose();
  }, [exceedsApprovedAreaLimit, onClose]);

  const handleConfirm = useCallback(() => {
    if (exceedsApprovedAreaLimit) trackWarningResolved("proceeded");
    onConfirm(comment.trim());
  }, [comment, exceedsApprovedAreaLimit, onConfirm]);

  return (
    <ModalConfirmation
      modal={false}
      open={open}
      onOpenChange={handleClose}
      size="large"
      contentPadding={false}
      title={t("Approve polygons?")}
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
              <ApprovableSummary approvableTotals={approvableTotals} selectedCount={selectedCount} />
            </Text>
            <SimpleDivider className="my-4" />
            <ApprovedProjectArea areaStats={areaStats} />
          </Box>
          <ApprovalCommentBox comment={comment} onCommentChange={setComment} />
        </Flex>
      }
      confirmButton={{
        id: "confirm",
        children: t("Approve"),
        disabled: approvableTotals == null || approvableTotals.count === 0,
        onClick: handleConfirm
      }}
    />
  );
};

export default SelectAllApproveConfirmation;
