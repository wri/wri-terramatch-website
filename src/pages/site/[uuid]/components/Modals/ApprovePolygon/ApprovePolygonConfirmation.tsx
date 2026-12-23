import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useMemo, useState } from "react";

import { useMyUser } from "@/connections/User";
import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";
import CommentInput from "@/redesignComponents/content/Message/CommentInput";
import { useTableSelection } from "@/redesignComponents/dataDisplay/Table/useTableSelection";
import { WarningIcon } from "@/redesignComponents/foundations/Icons";
import SimpleDivider from "@/redesignComponents/miscellaneous/Dividers/SimpleDivider";
import InlineMessage from "@/redesignComponents/status/InlineMessage/InlineMessage";
import { formatPolygonTargetId, trackPolygonApprovalWarningResolved } from "@/utils/polygonAnalytics";

import type { PolygonTableRow } from "../../PolygonTableRow";
import ApprovedProjectArea from "./ApprovedProjectArea";
import { sumAreaBeingApproved } from "./approvePolygonAreaStats";
import PolygonApprovalTable from "./PolygonApprovalTable";
import { useApprovedProjectAreaStats } from "./useApprovedProjectAreaStats";

const formatAuthorName = (firstName?: string | null, lastName?: string | null): string =>
  firstName == null && lastName == null ? "Unknown User" : `${firstName ?? ""} ${lastName ?? ""}`.trim();

export interface ApprovePolygonConfirmationProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  polygons: PolygonTableRow[];
  projectUuid?: string | null;
  onApprove?: (comment: string, selectedPolygons: PolygonTableRow[]) => void | Promise<void>;
}

const ApprovePolygonConfirmation: FC<ApprovePolygonConfirmationProps> = ({
  open,
  onOpenChange,
  polygons,
  projectUuid,
  onApprove
}) => {
  const t = useT();
  const [, { user }] = useMyUser();
  const [isSaving, setIsSaving] = useState(false);
  const [comment, setComment] = useState("");

  const { selectedRows, handleRowSelected, onAllItemsSelected, setSelectedRowIds } = useTableSelection(true, polygons);

  useEffect(() => {
    if (!open) {
      setComment("");
      return;
    }
    setSelectedRowIds(new Set(polygons.map(polygon => polygon.id)));
  }, [open, polygons, setSelectedRowIds]);

  const currentUserName = formatAuthorName(user?.firstName, user?.lastName);

  const areaBeingApproved = useMemo(() => sumAreaBeingApproved(selectedRows), [selectedRows]);
  const areaStats = useApprovedProjectAreaStats(projectUuid, open, areaBeingApproved);

  const isSinglePolygon = polygons.length === 1;
  const exceedsApprovedAreaLimit = areaStats?.exceedsApprovedAreaLimit === true;

  const trackWarningResolved = useCallback(
    (outcome: "proceeded" | "cancelled") =>
      trackPolygonApprovalWarningResolved({
        polygonId: formatPolygonTargetId(selectedRows.map(({ id }) => String(id))),
        outcome
      }),
    [selectedRows]
  );

  const handleModalOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen && exceedsApprovedAreaLimit && !isSaving) trackWarningResolved("cancelled");
      onOpenChange(nextOpen);
    },
    [exceedsApprovedAreaLimit, isSaving, onOpenChange, trackWarningResolved]
  );

  const handleApprove = useCallback(async () => {
    if (onApprove == null || selectedRows.length === 0) {
      onOpenChange(false);
      return;
    }

    if (exceedsApprovedAreaLimit) trackWarningResolved("proceeded");

    try {
      setIsSaving(true);
      await onApprove(comment.trim(), selectedRows);
      onOpenChange(false);
    } finally {
      setIsSaving(false);
    }
  }, [comment, exceedsApprovedAreaLimit, onApprove, onOpenChange, selectedRows, trackWarningResolved]);

  return (
    <ModalConfirmation
      modal={false}
      open={open}
      onOpenChange={handleModalOpenChange}
      size="large"
      contentPadding={false}
      title={polygons.length === 1 ? t("Approve polygon?") : t("Approve polygons?")}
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
                caption={t(
                  isSinglePolygon
                    ? "Approving this polygon will exceed the 125% approved area limit."
                    : "Approving these polygons will exceed the 125% approved area limit."
                )}
              />
            )}
            <Text textStyle="400" color="neutral.900" display={"flex"} gap={0.5} alignItems={"center"} mb={4}>
              {t(`You're about to approve the following ${polygons.length === 1 ? "polygon" : "polygons"}:`)}
            </Text>
            <Box maxW="100%">
              <PolygonApprovalTable
                polygons={polygons}
                selectedRows={selectedRows}
                onRowSelected={handleRowSelected}
                onAllItemsSelected={onAllItemsSelected}
              />
            </Box>
            <SimpleDivider className="mb-4 mt-0.5" />
            <ApprovedProjectArea areaStats={areaStats} />
          </Box>
          <Box bg="neutral.200" mb={-0.5}>
            <SimpleDivider />
            <CommentInput
              label={t("Comment")}
              showOptionalLabel={true}
              caption={t("Add a comment about this approval.")}
              name={currentUserName}
              placeholder={t("Write a message...")}
              value={comment}
              onValueChange={setComment}
              showSendIcon={false}
              showAttachFileIcon={false}
              className="px-4 pt-2 pb-4"
            />
          </Box>
        </Flex>
      }
      confirmButton={{
        id: "save",
        children: t("Approve"),
        disabled: isSaving || selectedRows.length === 0,
        onClick: () => void handleApprove()
      }}
    />
  );
};

export default ApprovePolygonConfirmation;
