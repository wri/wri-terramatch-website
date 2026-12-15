import { useT } from "@transifex/react";
import { flattenDeep, uniq } from "lodash";
import { useMemo } from "react";

import { useForm } from "@/connections/Form";
import { useReportingFramework } from "@/connections/ReportingFramework";
import { BulkUploadWarning, TreeBulkUploadAttributes } from "@/generated/v3/entityService/entityServiceSchemas";
import { isNotNull } from "@/utils/array";
import Log from "@/utils/log";

export type TreeSpeciesCollection = TreeBulkUploadAttributes["collection"];

export type TreeSpeciesUploadErrorSeverity = "saved-for-review" | "not-saved";

export type TreeSpeciesUploadError = {
  id: number;
  title: string;
  description: string;
  severity: TreeSpeciesUploadErrorSeverity;
};

export const TREE_SPECIES_UPLOAD_LIMIT_MB = 10;

export const TREE_SPECIES_UPLOAD_LIMIT_BYTES = TREE_SPECIES_UPLOAD_LIMIT_MB * 1024 * 1024;

const getCollectionLabel = (t: typeof useT, collection: string) => {
  switch (collection) {
    case "tree-planted":
      return t("Trees Planted");
    case "replanting":
      return t("Trees Replanted");
    case "anr":
      return t("Assisted Natural Regeneration");
    case "non-tree":
      return t("Non-Tree");
    case "invasive":
      return t("Invasive");
    case "established":
      return t("Established");
    default:
      return t("Unknown type");
  }
};

/** The tree species collections in the framework's site report form, which are the ones a CSV can fill in. */
export const useSiteReportTreeCollections = (frameworkKey: string | null) => {
  const t = useT();
  const [, { data: reportingFramework }] = useReportingFramework({ frameworkKey: frameworkKey ?? undefined });
  const formUuid = reportingFramework?.siteReportFormUuid;
  const [, { data: form }] = useForm({ id: formUuid ?? undefined, enabled: formUuid != null });

  return useMemo(
    () =>
      form == null
        ? []
        : uniq(
            flattenDeep(
              form.sections.map(({ questions }) => [
                ...questions,
                ...questions.map(({ children }) => children).filter(isNotNull)
              ])
            )
              .filter(({ inputType }) => inputType === "treeSpecies")
              .map(({ collection }) => collection)
              .filter(isNotNull)
          ).map(collection => ({ value: collection, label: getCollectionLabel(t, collection) })),
    [form, t]
  );
};

/** The CSV column letter for a 1-based column number (1 → A, 27 → AA). */
const toColumnLetter = (column: number): string => {
  let letters = "";
  for (let remaining = column; remaining > 0; remaining = Math.floor((remaining - 1) / 26)) {
    letters = String.fromCharCode(65 + ((remaining - 1) % 26)) + letters;
  }
  return letters;
};

const getLocationLabel = (t: typeof useT, location: BulkUploadWarning["location"] | undefined) => {
  if (location?.row != null) return t("Row {row}", { row: location.row });
  if (location?.col != null) return t("Column {column}", { column: toColumnLetter(location.col) });
  return null;
};

const getWarningContent = (
  t: typeof useT,
  { code, message, variables }: BulkUploadWarning
): Omit<TreeSpeciesUploadError, "id"> => {
  switch (code) {
    case "TAXON_ID_MISSING":
      return {
        title: t("Scientific name not found"),
        description: t(
          "Species scientific name not found for {treeName}. This species will be saved to your site report(s) for project manager review.",
          variables
        ),
        severity: "saved-for-review"
      };
    case "TREE_NAME_MISSING":
      return {
        title: t("Species name missing"),
        description: t(
          "Species name missing. Please correct this entry. Data from this row will not be saved in your reports."
        ),
        severity: "not-saved"
      };
    case "SITE_NAME_MISSING":
      return {
        title: t("Site name missing"),
        description: t(
          "Site name missing. Please correct this entry. Data from this column will not be saved in your reports."
        ),
        severity: "not-saved"
      };
    case "SITE_NOT_FOUND":
      return {
        title: t("Site name invalid"),
        description: t(
          "Site name invalid: {site}. Please correct this entry. Data from this column will not be saved in your reports.",
          variables
        ),
        severity: "not-saved"
      };
    case "AMOUNT_UNSUPPORTED":
      return {
        title: t("Number invalid"),
        description: t(
          "Number not supported: {amountString}. Please use a whole number. Data from this cell will not be saved in your reports.",
          variables
        ),
        severity: "not-saved"
      };
    default:
      Log.error("No upload warning code defined", { code, message, variables });
      return { title: message, description: message, severity: "not-saved" };
  }
};

export const toTreeSpeciesUploadErrors = (t: typeof useT, warnings: BulkUploadWarning[]): TreeSpeciesUploadError[] =>
  warnings.map((warning, id) => {
    const { title, ...content } = getWarningContent(t, warning);
    const location = getLocationLabel(t, warning.location);
    return { id, title: location == null ? title : t("{location} · {error}", { location, error: title }), ...content };
  });
