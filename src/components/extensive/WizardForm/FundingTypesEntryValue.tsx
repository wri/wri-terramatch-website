import { Box } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import { getFundingTypesOptions } from "@/constants/options/fundingTypes";
import SectionTable, {
  SectionTableColumn,
  SectionTableRow
} from "@/redesignComponents/dataDisplay/Table/SectionTable/SectionTable";
import { formatFinancialTableValue } from "@/utils/financialReport";
import { formatOptionsList } from "@/utils/options";

const FUNDING_CURRENCY_CODE = "USD";

const YEAR_COLUMN_WIDTH = "9.5rem";

const VALUE_COLUMN_WIDTH = "15.5rem";

export type FundingTypeEntry = {
  uuid?: string;
  year: number;
  type: string;
  source: string;
  amount: number | null;
};

type FundingTypesEntryValueProps = {
  fundingTypes: FundingTypeEntry[];
};

const FundingTypesEntryValue: FC<FundingTypesEntryValueProps> = ({ fundingTypes }) => {
  const t = useT();

  const columns = useMemo<SectionTableColumn[]>(
    () => [
      { key: "year", label: t("Year"), width: YEAR_COLUMN_WIDTH },
      { key: "source", label: t("Funding Source") },
      { key: "value", label: t("Value"), width: VALUE_COLUMN_WIDTH }
    ],
    [t]
  );

  const rows = useMemo<SectionTableRow[]>(() => {
    const typeOptions = getFundingTypesOptions(t);
    return [...fundingTypes]
      .sort((a, b) => a.year - b.year)
      .map(({ uuid, year, type, source, amount }, index) => ({
        id: uuid ?? `${year}-${index}`,
        cells: {
          year: String(year),
          source: `${formatOptionsList(typeOptions, type)}, ${source}`,
          value: formatFinancialTableValue(amount, "currency", FUNDING_CURRENCY_CODE)
        }
      }));
  }, [fundingTypes, t]);

  return (
    <Box width="full" marginY={2}>
      <SectionTable columns={columns} rows={rows} />
    </Box>
  );
};

export default FundingTypesEntryValue;
