import { useT } from "@transifex/react";
import { useMemo } from "react";
import { Link, useBasename } from "react-admin";

import { formatEntryValue } from "@/admin/apiProvider/utils/entryFormat";
import Table from "@/components/elements/Table/Table";
import { VARIANT_TABLE_AIRTABLE_DASHBOARD } from "@/components/elements/Table/TableVariants";
import Text from "@/components/elements/Text/Text";
import Icon, { IconNames } from "@/components/extensive/Icon/Icon";
import { formatOptions } from "@/constants/options/disturbanceReports";
import { useFieldsProvider } from "@/context/wizardForm.provider";
import { useDisturbancePropertyAffectedOptions } from "@/hooks/translation/useDisturbancePropertyAffectedOptions";
import { TextVariants } from "@/types/common";
import { sanitizeHtml } from "@/utils/sanitizeHtml";

import Intensity from "./Intensity";

const parseFieldValue = (value: any) => {
  if (typeof value === "string" && value.startsWith("[") && value.endsWith("]")) {
    try {
      return JSON.parse(value);
    } catch (e) {
      return value;
    }
  }
  return value;
};

interface DisturbanceReportProps {
  id?: string;
  index?: number;
  values?: Record<string, any>;
}

interface PolygonAffected {
  polyUuid: string;
  polyName: string;
  siteUuid: string;
}

const TextEntry = ({
  value,
  variant = "text-14",
  className = "leading-none text-blueCustom-900",
  variantLabel = "text-14-light",
  classNameLabel = "leading-none text-darkCustom-300",
  classNameContainer = "flex flex-col gap-2 capitalize",
  label
}: {
  value: any;
  variant?: TextVariants;
  className?: string;
  variantLabel?: TextVariants;
  classNameLabel?: string;
  classNameContainer?: string;
  label?: string;
}) =>
  value == null ? null : (
    <div className={classNameContainer}>
      <Text variant={variantLabel} className={classNameLabel}>
        {label}
      </Text>
      {Array.isArray(value) ? (
        <Text variant={variant} className={className}>
          {value.join(", ")}
        </Text>
      ) : typeof value === "string" || typeof value === "number" ? (
        <Text
          variant={variant}
          className={className}
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(formatEntryValue(value)) }}
        />
      ) : (
        <Text variant={variant} className={className}>
          {formatEntryValue(value)}
        </Text>
      )}
    </div>
  );

const DisturbanceReport = (props: DisturbanceReportProps) => {
  const { values = {} } = props;
  const basename = useBasename();
  const t = useT();

  // For now, we can assume that only this linked field key is being used for this input type because it's specific to
  // disturbance reports.
  const entriesField = useFieldsProvider().fieldByKey("dis-rep-entries");
  const disturbanceReportEntries = useMemo(() => values[entriesField?.name ?? ""] ?? [], [entriesField?.name, values]);

  const getFieldValue = (fieldName: string) => {
    const field = disturbanceReportEntries.find((f: any) => f.name === fieldName);
    return field ? parseFieldValue(field.value) : null;
  };

  const disturbanceType = getFieldValue("disturbance-type");
  const disturbanceSubtype = getFieldValue("disturbance-subtype");
  const intensity = getFieldValue("intensity");
  const extent = getFieldValue("extent");
  const propertyAffected = getFieldValue("property-affected");
  const peopleAffected = getFieldValue("people-affected");
  const disturbanceStartDate = getFieldValue("disturbance-start-date");
  const financialLoss = getFieldValue("financial-loss");
  const sitesAffected = getFieldValue("site-affected");
  const polygonsAffected = getFieldValue("polygon-affected");
  const nurseriesAffected = getFieldValue("nursery-affected");
  const disturbanceEndDate = getFieldValue("disturbance-end-date");

  const DISTURBANCE_PROPERTY_AFFECTED_OPTIONS = useDisturbancePropertyAffectedOptions();

  const formatValuesWithOptions = (values: string[], options: Array<{ value: string; title: string }>) => {
    if (!Array.isArray(values)) return values;
    return values.map(value => {
      const option = options.find(opt => opt.value === value);
      return option ? option.title : value;
    });
  };

  const formattedPropertyAffected = formatValuesWithOptions(propertyAffected, DISTURBANCE_PROPERTY_AFFECTED_OPTIONS);
  const formattedSubtype = formatOptions(disturbanceSubtype);

  const sitesAffectedColumns = [
    {
      accessorKey: "sitesAffected",
      header: t("Sites Affected"),
      cell: ({ getValue, row }: any) => (
        <Text variant="text-14-light" className="flex items-center gap-2 leading-none text-blueCustom-900">
          {getValue()}
          <Link
            className="h-4 w-4 cursor-pointer text-darkCustom-300 hover:text-primary"
            to={`${basename}${`/site/${row.original?.siteUuid}/show`}`}
          >
            <Icon name={IconNames.LINK_PA} className="h-4 w-4" />
          </Link>
        </Text>
      ),
      enableSorting: false,
      meta: { width: "50%" }
    },
    {
      accessorKey: "polygonAffected",
      header: t("Polygons Affected"),
      enableSorting: false,
      meta: { width: "50%" }
    }
  ];

  const nurseriesAffectedColumns = [
    {
      accessorKey: "nurseriesAffected",
      header: t("Nurseries Affected"),
      cell: ({ getValue, row }: any) => (
        <Text variant="text-14-light" className="flex items-center gap-2 leading-none text-blueCustom-900">
          {getValue()}
          <Link
            className="h-4 w-4 cursor-pointer text-darkCustom-300 hover:text-primary"
            to={`${basename}${`/nursery/${row.original?.nurseryUuid}/show`}`}
          >
            <Icon name={IconNames.LINK_PA} className="h-4 w-4" />
          </Link>
        </Text>
      ),
      enableSorting: false,
      meta: { width: "50%" }
    }
  ];

  const sitesAffectedData = Array.isArray(sitesAffected)
    ? sitesAffected.map((site: { siteUuid: string; siteName: string }) => {
        const sitePolygons =
          polygonsAffected?.flat().filter((poly: PolygonAffected) => poly?.siteUuid === site?.siteUuid) ?? [];

        return {
          sitesAffected: site?.siteName,
          siteUuid: site?.siteUuid,
          polygonAffected: sitePolygons?.map((poly: PolygonAffected) => poly?.polyName).join(", ")
        };
      })
    : [];

  const nurseriesAffectedData = Array.isArray(nurseriesAffected)
    ? nurseriesAffected.map((nursery: { nurseryUuid: string; nurseryName: string }) => {
        return {
          nurseriesAffected: nursery?.nurseryName,
          nurseryUuid: nursery?.nurseryUuid
        };
      })
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Text variant="text-20-bold" className="leading-none" />
        <div className="grid grid-cols-3 gap-x-4 gap-y-6">
          <TextEntry value={disturbanceType ?? t("Answer Not Provided")} label={t("Disturbance Type")} />
          <TextEntry
            value={formattedSubtype ?? t("Answer Not Provided")}
            label={t("Disturbance Subtype")}
            classNameContainer="col-span-2 flex flex-col gap-2"
            className="text-blueCustom-900"
          />

          <div className="flex flex-col gap-2">
            <Text variant="text-14-light" className="leading-none text-darkCustom-300">
              {t("Intensity")}
            </Text>
            {["low", "medium", "high"].includes(intensity?.toLowerCase()) ? (
              <Intensity className="text-blueCustom-900" intensity={intensity?.toLowerCase()} />
            ) : (
              <Text variant="text-14" className="leading-none text-blueCustom-900">
                {t("Answer Not Provided")}
              </Text>
            )}
          </div>

          <TextEntry value={extent ?? t("Answer Not Provided")} label={t("Extent")} />
          <TextEntry
            value={peopleAffected ? Number(peopleAffected).toLocaleString() : t("Answer Not Provided")}
            label={t("People Affected")}
          />
          <TextEntry
            value={formattedPropertyAffected ?? t("Answer Not Provided")}
            label={t("Property Affected")}
            classNameContainer="col-span-3 flex flex-col gap-2"
            className="text-blueCustom-900"
          />
          <TextEntry value={disturbanceStartDate ?? t("Answer Not Provided")} label={t("Disturbance Start Date")} />
          <TextEntry value={disturbanceEndDate ?? t("Answer Not Provided")} label={t("Disturbance End Date")} />
          <TextEntry
            value={financialLoss ? `${Number(financialLoss).toLocaleString()}` : t("Answer Not Provided")}
            label={t("Financial Loss")}
          />
        </div>
      </div>

      <Table
        data={sitesAffectedData}
        columns={sitesAffectedColumns}
        hasPagination={false}
        invertSelectPagination={false}
        variant={VARIANT_TABLE_AIRTABLE_DASHBOARD}
      />

      <Table
        data={nurseriesAffectedData}
        columns={nurseriesAffectedColumns}
        hasPagination={false}
        invertSelectPagination={false}
        variant={VARIANT_TABLE_AIRTABLE_DASHBOARD}
      />
    </div>
  );
};

export default DisturbanceReport;
