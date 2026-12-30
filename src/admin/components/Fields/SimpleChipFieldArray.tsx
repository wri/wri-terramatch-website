import { Typography } from "@mui/material";
import { get } from "lodash";
import { ArrayField, ArrayFieldProps, ChipField, FunctionField, SingleFieldList, useRecordContext } from "react-admin";

import { Choice } from "@/admin/types/common";

interface SimpleChipFieldArrayProps extends Omit<ArrayFieldProps, "children"> {
  choices: Choice[];
  valueByPath?: Boolean;
}

const SimpleChipFieldArray = (props: SimpleChipFieldArrayProps) => {
  const recordContext = useRecordContext();
  // The record is undefined until it loads (e.g. in a show page's aside when the page is loaded directly).
  const sourceValue =
    recordContext == null
      ? undefined
      : props.valueByPath
      ? get(recordContext, props.source!)
      : recordContext[props.source!];

  //fix: RA crashes when null or undefined passed to an arrayField
  if (!Array.isArray(sourceValue)) {
    return (
      <Typography component="span" variant="body2">
        {props.emptyText || "Not Provided"}
      </Typography>
    );
  }

  return (
    <ArrayField {...props}>
      <SingleFieldList linkType={false}>
        <FunctionField
          // This is an array of scalar values; SingleFieldList passes each value through as the record.
          render={(record: Record<string, unknown>) => (
            <ChipField
              record={{ name: props.choices.find(i => i.id === (record as unknown as string))?.name }}
              source="name"
            />
          )}
        />
      </SingleFieldList>
    </ArrayField>
  );
};

export default SimpleChipFieldArray;
