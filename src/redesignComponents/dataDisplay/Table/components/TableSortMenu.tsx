import { useT } from "@transifex/react";
import { FC, useCallback, useMemo } from "react";

import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import Menu from "@/redesignComponents/actions/Buttons/Menu/Menu";
import { ChevronDownIcon } from "@/redesignComponents/foundations/Icons";

import type { TableColumn } from "../Table";
import type { SortColumn } from "../tableUtils";

const SORT_VALUE_SEPARATOR = ":";

const toSortValue = (key: string, order: "asc" | "desc") => [order, key].join(SORT_VALUE_SEPARATOR);

type TableSortMenuProps = {
  columns: TableColumn[];
  onSortColumn: (sortColumn: SortColumn) => void;
};

const TableSortMenu: FC<TableSortMenuProps> = ({ columns, onSortColumn }) => {
  const t = useT();
  const items = useMemo(
    () =>
      columns.map(({ key, label }) => ({
        label,
        value: key,
        submenu: [
          { label: t("Ascending"), value: toSortValue(key, "asc") },
          { label: t("Descending"), value: toSortValue(key, "desc") }
        ]
      })),
    [columns, t]
  );
  const handleSelect = useCallback(
    (value: string) => {
      const [order, key] = value.split(SORT_VALUE_SEPARATOR);
      onSortColumn({ key, order });
    },
    [onSortColumn]
  );

  return (
    <Menu
      key={columns.map(({ key }) => key).join()}
      label={t("Sort by")}
      items={items}
      onSelect={handleSelect}
      customTrigger={
        <Button className="ml-auto shrink-0" variant="borderless" size="small" rightIcon={<ChevronDownIcon />}>
          {t("Sort by")}
        </Button>
      }
    />
  );
};

export default TableSortMenu;
