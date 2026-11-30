import { useT } from "@transifex/react";
import { FC, memo, useCallback, useState } from "react";

import AttentionBadge from "@/components/extensive/EntityIndex/AttentionBadge";
import { useEntityIndexAnalytics } from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import type { ProjectNurseriesMetaDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useIndexAccordionOpen } from "@/hooks/useIndexAccordionOpen";
import Accordion from "@/redesignComponents/containers/Accordion/Accordion";
import ListSectionHeader from "@/redesignComponents/containers/Accordion/ListSectionHeader";

import { type NurseryProjectFilters, useNurseryProjectRows } from "../useNurseryProjectRows";
import NurseryProjectBody from "./NurseryProjectBody";

type NurseryProjectSectionProps = {
  meta: ProjectNurseriesMetaDto;
  filters: NurseryProjectFilters;
  isFiltered?: boolean;
  defaultOpen?: boolean;
  openResetKey?: string;
};

/**
 * One project in the nurseries index. Its nurseries load the first time the section opens, the same way the
 * reports index loads each project's reports.
 */
const NurseryProjectSection: FC<NurseryProjectSectionProps> = ({
  meta,
  filters,
  isFiltered = false,
  defaultOpen = false,
  openResetKey
}) => {
  const t = useT();
  const analytics = useEntityIndexAnalytics();
  const [open, setOpen] = useIndexAccordionOpen({ defaultOpen, resetKey: openResetKey });
  const [loadRequested, setLoadRequested] = useState(defaultOpen);
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        setLoadRequested(true);
        analytics?.trackAccordionExpanded(meta.uuid);
      }
      setOpen(nextOpen);
    },
    [analytics, meta.uuid, setOpen]
  );

  const nurseries = useNurseryProjectRows(meta, filters, loadRequested);

  return (
    <Accordion
      variant="tertiary"
      open={open}
      onOpenChange={handleOpenChange}
      className="overflow-hidden rounded bg-theme-neutral-100"
      classNameHeader="!mb-0"
      header={
        <ListSectionHeader
          level="top-level"
          title={meta.name ?? t("Project")}
          titleHref={`/project/${meta.uuid}`}
          caption={meta.organisationName ?? ""}
          open={open}
          statusLabels={<AttentionBadge count={meta.nurseriesRequiringAttention} />}
        />
      }
    >
      {open ? <NurseryProjectBody meta={meta} nurseries={nurseries} isFiltered={isFiltered} /> : null}
    </Accordion>
  );
};

export default memo(NurseryProjectSection);
