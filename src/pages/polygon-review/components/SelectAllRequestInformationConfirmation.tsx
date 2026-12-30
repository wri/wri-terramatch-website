import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useEffect, useState } from "react";

import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";

import InformationRequestCommentBox from "../../site/[uuid]/components/Modals/RequestInformation/InformationRequestCommentBox";

type SelectAllRequestInformationConfirmationProps = {
  open: boolean;
  selectedCount: number;
  onClose: () => void;
  onConfirm: (comment: string) => void;
};

const SelectAllRequestInformationConfirmation: FC<SelectAllRequestInformationConfirmationProps> = ({
  open,
  selectedCount,
  onClose,
  onConfirm
}) => {
  const t = useT();
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!open) setComment("");
  }, [open]);

  return (
    <ModalConfirmation
      modal={false}
      open={open}
      onOpenChange={onClose}
      size="large"
      contentPadding={false}
      title={t("Request information?")}
      contentLayout="custom"
      content={
        <Flex className="flex-col gap-4">
          <Text textStyle="400" color="neutral.900" px={4} pt={4}>
            {t("You're about to request additional information for the {count} selected polygons.", {
              count: selectedCount.toLocaleString()
            })}
          </Text>
          <InformationRequestCommentBox comment={comment} onCommentChange={setComment} />
        </Flex>
      }
      confirmButton={{
        id: "confirm",
        children: t("Request Information"),
        disabled: comment.trim() === "",
        onClick: () => onConfirm(comment.trim())
      }}
      footerBorderColor="warning.300"
    />
  );
};

export default SelectAllRequestInformationConfirmation;
