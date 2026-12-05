import { Box } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import { useEntityIndexAnalytics } from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import { getThemedColor } from "@/lib/theme";
import ActionCell from "@/redesignComponents/dataDisplay/Table/components/ActionCell";
import { EditIcon } from "@/redesignComponents/foundations/Icons";

import type { NurseryIndexRow } from "../nurseryIndex.types";
import { isNurseryEditable } from "../nurseryIndexSubmit";

const NurseryIndexEditButton: FC<{ nursery: NurseryIndexRow }> = ({ nursery }) => {
  const t = useT();
  const analytics = useEntityIndexAnalytics();
  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName: "nurseries",
    entityUUID: nursery.uuid,
    entityStatus: nursery.status ?? "draft",
    updateRequestStatus: nursery.updateRequestStatus,
    feedback: nursery.feedback,
    useInformationRequiredModal: true
  });

  if (!isNurseryEditable(nursery)) return null;

  return (
    <>
      {EditModals}
      <Box pr="1.5625rem">
        <ActionCell
          button={{
            children: t("Edit"),
            onClick: () => {
              analytics?.trackRowActionClicked({
                actionType: "edit",
                entityType: "nursery",
                entityId: nursery.id,
                status: nursery.status
              });
              handleEdit();
            },
            leftIcon: (
              <EditIcon
                css={{
                  "& svg path": {
                    fill: getThemedColor("neutral", 900) + " !important",
                    color: getThemedColor("neutral", 900) + " !important"
                  }
                }}
              />
            )
          }}
        />
      </Box>
    </>
  );
};

export default NurseryIndexEditButton;
