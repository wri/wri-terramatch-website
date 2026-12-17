import { Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useState } from "react";

import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import Tooltip from "@/redesignComponents/actions/Tooltip/Tooltip";
import { PlusIcon } from "@/redesignComponents/foundations/Icons";

import { TreeSpeciesUploadPeriod } from "../../reportIndex.types";
import TreeSpeciesUploadModal from "./TreeSpeciesUploadModal";

export const REPORT_ACTION_DISABLED_CLASS =
  "disabled:!border-theme-neutral-300 disabled:!bg-theme-neutral-100 disabled:!text-theme-neutral-500";

type AddTreeSpeciesActionProps = {
  isAllProjectsView: boolean;
  periods?: TreeSpeciesUploadPeriod[];
};

const AddTreeSpeciesAction: FC<AddTreeSpeciesActionProps> = ({ isAllProjectsView, periods }) => {
  const t = useT();
  // The periods are kept from when the modal opened: an upload reloads the reports, which briefly clears `periods`,
  // and the modal must stay mounted through that reload to show the upload result.
  const [modalPeriods, setModalPeriods] = useState<TreeSpeciesUploadPeriod[]>();
  const openModal = useCallback(() => setModalPeriods(periods), [periods]);
  const handleOpenChange = useCallback((open: boolean) => {
    if (!open) setModalPeriods(undefined);
  }, []);

  let disabledMessage: string | undefined;
  if (isAllProjectsView) {
    disabledMessage = t("Select a project to add tree species");
  } else if (periods != null && periods.length === 0) {
    disabledMessage = t("This project does not have any reports eligible for bulk tree species upload.");
  }
  const disabled = disabledMessage != null || periods == null;

  const button = (
    <Button
      variant="secondary"
      size="small"
      leftIcon={<PlusIcon boxSize="0.625rem" />}
      disabled={disabled}
      onClick={openModal}
      className={REPORT_ACTION_DISABLED_CLASS}
    >
      {t("Add Tree Species")}
    </Button>
  );

  return (
    <>
      {disabledMessage == null ? (
        button
      ) : (
        <Tooltip content={disabledMessage} position="top">
          <Flex as="span" className="cursor-not-allowed [&>button]:pointer-events-none">
            {button}
          </Flex>
        </Tooltip>
      )}
      {modalPeriods != null && <TreeSpeciesUploadModal open onOpenChange={handleOpenChange} periods={modalPeriods} />}
    </>
  );
};

export default AddTreeSpeciesAction;
