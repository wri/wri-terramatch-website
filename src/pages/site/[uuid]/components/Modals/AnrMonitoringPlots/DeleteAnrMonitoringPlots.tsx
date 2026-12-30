import { Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback } from "react";

import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";
import ModalWarningContent from "@/redesignComponents/containers/Modal/ModalWarningContent";

type DeleteAnrMonitoringPlotsProps = {
  isDeleting?: boolean;
  onDelete: () => Promise<boolean>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

const DeleteAnrMonitoringPlots: FC<DeleteAnrMonitoringPlotsProps> = ({
  isDeleting = false,
  onDelete,
  onOpenChange,
  open
}) => {
  const t = useT();

  const handleDelete = useCallback(async () => {
    const isDeleted = await onDelete();
    if (isDeleted) {
      onOpenChange(false);
    }
  }, [onDelete, onOpenChange]);

  return (
    <ModalConfirmation
      modal={false}
      open={open}
      onOpenChange={onOpenChange}
      size="medium"
      title={t("Delete monitoring plots?")}
      contentLayout="custom"
      content={
        <ModalWarningContent>
          <Text textStyle="400" color="neutral.900">
            {t("Are you sure you want to delete these ANR monitoring plots?")}
          </Text>
          <Text textStyle="400-bold" color="neutral.900">
            {t("This action cannot be undone.")}
          </Text>
        </ModalWarningContent>
      }
      confirmButton={{
        id: "delete",
        variant: "negative",
        classNameContainer: "!w-1/2",
        className: "!w-full",
        children: isDeleting ? t("Deleting...") : t("Delete"),
        loading: isDeleting,
        disabled: isDeleting,
        onClick: () => void handleDelete()
      }}
      cancelButton={{ className: "!w-1/2", disabled: isDeleting }}
    />
  );
};

export default DeleteAnrMonitoringPlots;
