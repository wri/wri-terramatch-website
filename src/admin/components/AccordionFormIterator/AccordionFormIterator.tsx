/**
 * This file is an extension of SimpleFormIterator
 */
import { Accordion, AccordionSummary, styled } from "@mui/material";
import clsx from "clsx";
import get from "lodash/get";
import * as React from "react";
import { FC } from "react";
import {
  AddItemButton as DefaultAddItemButton,
  RecordContextProvider,
  ReOrderButtons as DefaultReOrderButtons,
  SimpleFormIteratorBase,
  SimpleFormIteratorClasses,
  SimpleFormIteratorPrefix,
  SimpleFormIteratorProps,
  useArrayInput,
  useEvent,
  useGetArrayInputNewItemDefaults,
  useRecordContext,
  useWrappedSource
} from "react-admin";

import { AccordionFormIteratorItem } from "@/admin/components/AccordionFormIterator/AccordionFormIteratorItem";

export interface AccordionFormIteratorProps extends SimpleFormIteratorProps {
  accordionSummaryTitle: (index: number, fields: any[]) => string;
  summaryChildren?: React.ReactNode;
  addItemFactory?: () => any;
}

export const AccordionFormIterator: FC<AccordionFormIteratorProps> = props => {
  const {
    addButton = <DefaultAddItemButton />,
    removeButton,
    reOrderButtons = <DefaultReOrderButtons />,
    children,
    className,
    resource,
    disabled,
    disableAdd,
    disableRemove,
    disableReordering,
    inline,
    getItemLabel = false,
    fullWidth,
    sx,
    summaryChildren,
    addItemFactory,
    accordionSummaryTitle
  } = props;

  const finalSource = useWrappedSource("");
  const { fields } = useArrayInput(props);
  const record = useRecordContext(props);
  const records = get(record, finalSource);
  const getArrayInputNewItemDefaults = useGetArrayInputNewItemDefaults(fields);
  const getItemDefaults = useEvent((item: unknown = undefined) => {
    if (item != null) return item;
    return addItemFactory != null ? addItemFactory() : getArrayInputNewItemDefaults(children);
  });

  return (
    <SimpleFormIteratorBase getItemDefaults={getItemDefaults} {...props}>
      <Root className={clsx(className, fullWidth && "fullwidth", disabled && "disabled")} sx={sx}>
        <ul className={SimpleFormIteratorClasses.list}>
          {fields.map((member, index, array) => (
            <RecordContextProvider key={member.id} value={records?.[index] ?? {}}>
              <AccordionFormIteratorItem
                summaryTitle={accordionSummaryTitle(index, array)}
                disabled={disabled}
                disableRemove={disableRemove}
                disableReordering={disableReordering}
                fields={fields}
                getItemLabel={getItemLabel}
                index={index}
                removeButton={removeButton}
                reOrderButtons={reOrderButtons}
                resource={resource}
                inline={inline}
                summaryChildren={summaryChildren}
              >
                {children}
              </AccordionFormIteratorItem>
            </RecordContextProvider>
          ))}
          {!disableAdd && (
            <Accordion className={SimpleFormIteratorClasses.add} expanded={false}>
              <AccordionSummary>{addButton}</AccordionSummary>
            </Accordion>
          )}
        </ul>
      </Root>
    </SimpleFormIteratorBase>
  );
};

const Root = styled("div", {
  name: SimpleFormIteratorPrefix,
  overridesResolver: (props, styles) => styles.root
})(({ theme }) => ({
  "&": {
    marginTop: theme.spacing(3)
  },
  "& > ul": {
    padding: 0,
    marginTop: 0,
    marginBottom: 0
  },
  "& > ul > li:last-child": {
    // hide the last separator
    borderBottom: "none"
  },
  [`& .${SimpleFormIteratorClasses.line}`]: {
    display: "flex",
    flexDirection: "column",
    listStyleType: "none",
    [theme.breakpoints.down("sm")]: { display: "block" }
  },
  [`& .${SimpleFormIteratorClasses.index}`]: {
    display: "flex",
    alignItems: "top",
    marginRight: theme.spacing(1),
    marginTop: theme.spacing(1),
    [theme.breakpoints.down("md")]: { display: "none" }
  },
  [`& .${SimpleFormIteratorClasses.form}`]: {
    alignItems: "flex-start",
    display: "flex",
    flexDirection: "column"
  },
  [`&.fullwidth > ul > li > .${SimpleFormIteratorClasses.form}`]: {
    flex: 2
  },
  [`& .${SimpleFormIteratorClasses.inline}`]: {
    flexDirection: "row",
    columnGap: "1em",
    flexWrap: "wrap"
  },
  [`& .${SimpleFormIteratorClasses.action}`]: {
    display: "flex",
    justifyContent: "end",
    marginTop: theme.spacing(3),
    paddingTop: theme.spacing(3),
    borderTop: `solid 1px ${theme.palette.divider}`
  },
  [`& .${SimpleFormIteratorClasses.buttons}`]: {
    display: "flex",
    justifyContent: "center",
    marginTop: "2rem"
  },
  [`& .${SimpleFormIteratorClasses.add}`]: {
    borderBottom: "none",
    "& .button-add": {
      margin: "auto"
    }
  },
  [`& .${SimpleFormIteratorClasses.clear}`]: {
    borderBottom: "none"
  },
  [`& .${SimpleFormIteratorClasses.line}:hover > .${SimpleFormIteratorClasses.action}`]: {
    visibility: "visible"
  }
}));
