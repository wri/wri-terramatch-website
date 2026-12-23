import { useT } from "@transifex/react";
import { FC } from "react";

import { InfoIcon } from "@/redesignComponents/foundations/Icons";
import InlineMessage from "@/redesignComponents/status/InlineMessage/InlineMessage";

import DeletePolygon from "../../site/[uuid]/components/Modals/DeletePolygon";
import PolygonBulkEditDrawer from "../../site/[uuid]/components/PolygonBulkEditDrawer";
import type { PolygonTableRow } from "../../site/[uuid]/components/PolygonTableRow";
import type { SelectAllDeleteEditActions } from "../hooks/useSelectAllDeleteEditActions";

type SelectAllDeleteEditProps = {
  actions: SelectAllDeleteEditActions;
  selectedRows: PolygonTableRow[];
  selectedCount: number;
};

const SelectAllDeleteEdit: FC<SelectAllDeleteEditProps> = ({ actions, selectedRows, selectedCount }) => {
  const t = useT();

  return (
    <>
      <DeletePolygon
        open={actions.isDeleteOpen}
        onOpenChange={actions.close}
        polygons={selectedRows}
        totalCount={selectedCount}
        onDelete={actions.deleteSelection}
        view="table"
        width="35rem"
        footnote={
          <InlineMessage
            label={t("This runs in the background, you can leave this page.")}
            variant="info-grey"
            size="full-width"
            icon={<InfoIcon />}
          />
        }
      />
      <PolygonBulkEditDrawer
        open={actions.isEditOpen}
        onOpenChange={actions.close}
        selectedPolygons={selectedRows}
        totalCount={selectedCount}
        onSave={actions.saveAttributes}
      />
    </>
  );
};

export default SelectAllDeleteEdit;
