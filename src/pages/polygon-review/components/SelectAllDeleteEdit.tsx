import { FC } from "react";

import DeletePolygon from "../../site/[uuid]/components/Modals/DeletePolygon";
import PolygonBulkEditDrawer from "../../site/[uuid]/components/PolygonBulkEditDrawer";
import type { PolygonTableRow } from "../../site/[uuid]/components/PolygonTableRow";
import type { SelectAllPolygonActions } from "../hooks/useSelectAllPolygonActions";
import BackgroundJobMessage from "./BackgroundJobMessage";

type SelectAllDeleteEditProps = {
  actions: SelectAllPolygonActions;
  selectedRows: PolygonTableRow[];
  selectedCount: number;
};

const SelectAllDeleteEdit: FC<SelectAllDeleteEditProps> = ({ actions, selectedRows, selectedCount }) => (
  <>
    <DeletePolygon
      open={actions.isDeleteOpen}
      onOpenChange={actions.closeDialog}
      polygons={selectedRows}
      totalCount={selectedCount}
      onDelete={actions.deleteSelection}
      view="table"
      width="35rem"
      footnote={<BackgroundJobMessage />}
    />
    <PolygonBulkEditDrawer
      open={actions.isEditOpen}
      onOpenChange={actions.closeDialog}
      selectedPolygons={selectedRows}
      totalCount={selectedCount}
      onSave={actions.saveAttributes}
    />
  </>
);

export default SelectAllDeleteEdit;
