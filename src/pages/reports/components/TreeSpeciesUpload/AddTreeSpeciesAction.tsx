import { Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useState } from "react";

import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import Tooltip from "@/redesignComponents/actions/Tooltip/Tooltip";
import { PlusIcon } from "@/redesignComponents/foundations/Icons";

import { TreeSpeciesUploadPeriod } from "../../reportIndex.types";
import TreeSpeciesUploadModal from "./TreeSpeciesUploadModal";

type AddTreeSpeciesActionProps = {
  isAllProjectsView: boolean;
  /** The project's periods that can take a tree species CSV; omit while they are loading. */
  periods?: TreeSpeciesUploadPeriod[];
};

const AddTreeSpeciesAction: FC<AddTreeSpeciesActionProps> = ({ isAllProjectsView, periods }) => {
  const t = useT();
  const [open, setOpen] = useState(false);
  const openModal = useCallback(() => setOpen(true), []);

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
    >
      {t("Add Tree Species")}
    </Button>
  );

  if (disabledMessage != null) {
    return (
      <Tooltip content={disabledMessage} position="top">
        <Flex as="span" className="cursor-not-allowed [&>button]:pointer-events-none">
          {button}
        </Flex>
      </Tooltip>
    );
  }

  return (
    <>
      {button}
      {open && periods != null && <TreeSpeciesUploadModal open={open} onOpenChange={setOpen} periods={periods} />}
    </>
  );
};

export default AddTreeSpeciesAction;
