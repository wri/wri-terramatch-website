/**
 * This file is an extension of SimpleFormIteratorItem
 */
import { ExpandMore } from "@mui/icons-material";
import { Accordion, AccordionDetails, AccordionSummary, Typography } from "@mui/material";
import clsx from "clsx";
import * as React from "react";
import {
  RaRecord,
  SimpleFormIteratorClasses,
  SimpleFormIteratorItemBase,
  SimpleFormIteratorItemProps,
  useRecordContext
} from "react-admin";

export interface AccordionFormIteratorItemProps extends SimpleFormIteratorItemProps {
  summaryTitle: string;
  summaryChildren?: React.ReactNode;
}

export const AccordionFormIteratorItem = React.forwardRef<HTMLLIElement, AccordionFormIteratorItemProps>(
  (props, ref) => {
    const {
      children,
      disabled,
      disableReordering,
      disableRemove,
      getItemLabel,
      index,
      inline = false,
      removeButton,
      reOrderButtons,
      summaryChildren,
      summaryTitle
    } = props;

    const record = useRecordContext(props);
    const [expandAccordion, setExpandAccordion] = React.useState(false);
    // Returns a boolean to indicate whether to disable the remove button for certain fields.
    // If disableRemove is a function, then call the function with the current record to
    // determining if the button should be disabled. Otherwise, use a boolean property that
    // enables or disables the button for all of the fields.
    const disableRemoveField = (record: RaRecord) => {
      if (typeof disableRemove === "boolean") {
        return disableRemove;
      }
      return disableRemove != null && disableRemove(record);
    };

    const label = typeof getItemLabel === "function" ? getItemLabel(index) : getItemLabel;

    return (
      <SimpleFormIteratorItemBase {...props}>
        <Accordion className="w-full" expanded={expandAccordion}>
          <AccordionSummary expandIcon={<ExpandMore onClick={() => setExpandAccordion(e => !e)} />}>
            <button
              className="flex-1 line-clamp-1"
              title={summaryTitle}
              type="button"
              onClick={() => setExpandAccordion(e => !e)}
            >
              {summaryTitle}
            </button>
            {summaryChildren}
            {!disableReordering && reOrderButtons}
          </AccordionSummary>
          <AccordionDetails>
            {expandAccordion ? (
              <li className={SimpleFormIteratorClasses.line} ref={ref}>
                {label !== false && label != null && (
                  <Typography variant="body2" className={SimpleFormIteratorClasses.index}>
                    {label}
                  </Typography>
                )}
                <section
                  className={clsx(
                    SimpleFormIteratorClasses.form,
                    inline && SimpleFormIteratorClasses.inline,
                    "space-y-6"
                  )}
                >
                  {children}
                </section>
                {!disabled && (
                  <span className={SimpleFormIteratorClasses.action}>
                    {record != null && !disableRemoveField(record) && removeButton}
                  </span>
                )}
              </li>
            ) : null}
          </AccordionDetails>
        </Accordion>
      </SimpleFormIteratorItemBase>
    );
  }
);
