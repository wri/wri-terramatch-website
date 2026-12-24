import { sortBy } from "lodash";
import { FC, MutableRefObject } from "react";
import { FormDataConsumerRenderParams, required, SelectArrayInput } from "react-admin";

const parseCollections = (value: string | undefined): string[] => {
  try {
    return value == null || value === "" ? [] : JSON.parse(value);
  } catch {
    return [];
  }
};

// Net profit already collects revenue (alongside expenses), so the two collections can't be combined.
const validateCollections = (value: string | undefined) => {
  const collections = parseCollections(value);
  return collections.includes("profit") && collections.includes("revenue")
    ? "Net Profit and Revenue cannot be selected together"
    : undefined;
};

type BuilderQuestion = { inputType?: string; collection?: string | null; children?: BuilderQuestion[] };
type BuilderValues = { steps?: { fields?: BuilderQuestion[] }[] };

const getFinancialCollections = (questions: BuilderQuestion[]): (string | null | undefined)[] =>
  questions.flatMap(({ inputType, collection, children }) => [
    ...(inputType === "financialIndicators" ? [collection] : []),
    ...getFinancialCollections(children ?? [])
  ]);

// The Profit Analysis and Revenue questions both own the revenue collection, so they can't be on the same form.
export const validateProfitAndRevenue = (_: unknown, values: BuilderValues) => {
  const collections = getFinancialCollections((values.steps ?? []).flatMap(({ fields }) => fields ?? []));
  return collections.includes("profit") && collections.includes("revenue")
    ? "Profit Analysis and Revenue cannot be added to the same form"
    : undefined;
};

type FinancialIndicatorsAdditionalOptionsProps = {
  selectRef: MutableRefObject<HTMLDivElement | null>;
  getSource: NonNullable<FormDataConsumerRenderParams["getSource"]>;
  // Set on the financial overview questions, which own a single group. The legacy question has none and
  // lets the admin select its collections.
  collection?: string | null;
};

const FinancialIndicatorsAdditionalOptions: FC<FinancialIndicatorsAdditionalOptionsProps> = ({
  selectRef,
  getSource,
  collection
}) => (
  <>
    <SelectArrayInput
      source={getSource("years")}
      label="Years multi-select"
      helperText="Select one or more years"
      choices={Array(6)
        .fill(0)
        .map((_, index) => {
          const year = new Date().getFullYear() - 5 + index;
          return { id: year, name: year };
        })}
      fullWidth
      // Saved in chronological order, so the form shows the years in that order whatever order they were picked in.
      parse={(value: number[] | undefined) => (value == null ? value : sortBy(value))}
      validate={
        collection === "profit" || collection === "revenue" ? [required(), validateProfitAndRevenue] : required()
      }
      options={{
        MenuProps: {
          PaperProps: {
            sx: {
              width: selectRef.current?.offsetWidth ? selectRef.current?.offsetWidth - 50 : "100%"
            }
          }
        }
      }}
    />
    {collection == null && (
      <SelectArrayInput
        source={getSource("collection")}
        label="Select Collections"
        helperText="Select one or more collections"
        choices={[
          { id: "profit", name: "Net Profit" },
          { id: "budget", name: "Budget" },
          { id: "revenue", name: "Revenue" },
          { id: "current-ratio", name: "Ratio" }
        ]}
        fullWidth
        validate={[required(), validateCollections]}
        options={{
          MenuProps: {
            PaperProps: {
              sx: {
                width: selectRef.current?.offsetWidth ? selectRef.current?.offsetWidth - 50 : "100%"
              }
            }
          }
        }}
        parse={(value: string[] | undefined) => (value ? JSON.stringify(value) : "[]")}
        format={parseCollections}
      />
    )}
  </>
);

export default FinancialIndicatorsAdditionalOptions;
