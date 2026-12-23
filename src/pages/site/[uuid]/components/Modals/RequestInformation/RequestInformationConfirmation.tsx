import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useState } from "react";

import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";

import type { PolygonTableRow } from "../../PolygonTableRow";
import PolygonApprovalTable from "../ApprovePolygon/PolygonApprovalTable";
import InformationRequestCommentBox from "./InformationRequestCommentBox";

export interface RequestInformationConfirmationProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  polygons: PolygonTableRow[];
  onRequestInformation?: (comment: string) => void | Promise<void>;
}

const RequestInformationConfirmation: FC<RequestInformationConfirmationProps> = ({
  open,
  onOpenChange,
  polygons,
  onRequestInformation
}) => {
  const t = useT();
  const [isSaving, setIsSaving] = useState(false);
  const [comment, setComment] = useState("");

  const isCommentMissing = comment.trim() === "";

  useEffect(() => {
    if (!open) {
      setComment("");
    }
  }, [open]);

  const handleConfirm = useCallback(async () => {
    if (onRequestInformation == null || isCommentMissing) {
      return;
    }
    try {
      setIsSaving(true);
      await onRequestInformation(comment.trim());
      onOpenChange(false);
    } finally {
      setIsSaving(false);
    }
  }, [comment, isCommentMissing, onRequestInformation, onOpenChange]);

  return (
    <ModalConfirmation
      modal={false}
      open={open}
      onOpenChange={onOpenChange}
      size="large"
      contentPadding={false}
      title={t("Request information?")}
      contentLayout="custom"
      content={
        <Flex className="flex-col gap-4">
          <Box px={4} pt={4}>
            <Text textStyle="400" color="neutral.900" mb={4}>
              {t(
                `Are you sure you want to request additional information for the following ${
                  polygons.length === 1 ? "polygon" : "polygons"
                }?`
              )}
            </Text>
            <Box maxW="100%">
              <PolygonApprovalTable
                polygons={polygons}
                selectable={false}
                showArea={false}
                showSite={polygons.some(({ entity }) => entity != null)}
              />
            </Box>
          </Box>
          <InformationRequestCommentBox comment={comment} onCommentChange={setComment} />
        </Flex>
      }
      confirmButton={{
        id: "confirm",
        children: t("Request Information"),
        disabled: isSaving || isCommentMissing,
        onClick: () => void handleConfirm()
      }}
      footerBorderColor="warning.300"
    />
  );
};

export default RequestInformationConfirmation;
