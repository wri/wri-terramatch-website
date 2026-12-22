import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import {
  ChangeEvent,
  DragEvent,
  FC,
  PropsWithChildren,
  ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState
} from "react";

import { loadFullSiteReport, pruneReportsMeta } from "@/connections/Entity";
import { treeBulkImportCsvGet, treeBulkImportCsvUpload } from "@/generated/v3/entityService/entityServiceComponents";
import { isTranslatableError } from "@/generated/v3/utils";
import { useDate } from "@/hooks/useDate";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import ButtonGroup from "@/redesignComponents/actions/Buttons/ButtonGroup/ButtonGroup";
import Modal from "@/redesignComponents/containers/Modal/Modal";
import RadioButtonGroup from "@/redesignComponents/Forms/Actions/RadioButton/Radio";
import SelectInput from "@/redesignComponents/Forms/Inputs/SelectInput";
import { UploadIcon } from "@/redesignComponents/foundations/Icons";
import InlineMessage from "@/redesignComponents/status/InlineMessage/InlineMessage";
import ApiSlice from "@/store/apiSlice";
import { getErrorMessages } from "@/utils/errors";
import Log from "@/utils/log";
import { parallelRequestHook } from "@/utils/parallelRequestHook";

import { TreeSpeciesUploadPeriod } from "../../reportIndex.types";
import { getIsoMonth, getIsoYear } from "../../reportPeriodFilter";
import {
  toTreeSpeciesUploadErrors,
  TREE_SPECIES_UPLOAD_LIMIT_BYTES,
  TREE_SPECIES_UPLOAD_LIMIT_MB,
  TreeSpeciesCollection,
  TreeSpeciesUploadError,
  useSiteReportTreeCollections
} from "./treeSpeciesUpload.utils";
import TreeSpeciesUploadResult from "./TreeSpeciesUploadResult";

const useUploadCsv = parallelRequestHook("treeBulkUploads", treeBulkImportCsvUpload);

const DEFAULT_COLLECTION: TreeSpeciesCollection = "tree-planted";

type UploadResult = {
  fileName: string;
  errors: TreeSpeciesUploadError[];
};

const refreshSiteReports = async (siteReportUuids: string[]) => {
  ApiSlice.pruneCache("siteReports", siteReportUuids);
  pruneReportsMeta();
  await Promise.all(siteReportUuids.map(id => loadFullSiteReport({ id })));
};

type UploadStepProps = {
  step: number;
  title: ReactNode;
};

const UploadStep: FC<PropsWithChildren<UploadStepProps>> = ({ step, title, children }) => (
  <Flex direction="column" gap={3} w="full">
    <Flex gap={3} alignItems="flex-start">
      <Flex h={6} w={5} flexShrink={0} alignItems="center" justifyContent="center">
        <Flex boxSize={5} rounded="full" bg="primary.700" alignItems="center" justifyContent="center">
          <Text textStyle="300-bold" color="neutral.100">
            {step}
          </Text>
        </Flex>
      </Flex>
      <Text flex={1} textStyle="400" color="neutral.900">
        {title}
      </Text>
    </Flex>
    {children != null && (
      <Flex direction="column" gap={2} pl={9} w="full">
        {children}
      </Flex>
    )}
  </Flex>
);

const BoldText: FC<PropsWithChildren> = ({ children }) => (
  <Text as="span" textStyle="400-bold">
    {children}
  </Text>
);

type TreeSpeciesUploadModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Mount the modal only while it's open, so closing it resets its state. */
  periods: TreeSpeciesUploadPeriod[];
};

const TreeSpeciesUploadModal: FC<TreeSpeciesUploadModalProps> = ({ open, onOpenChange, periods }) => {
  const t = useT();
  const { format } = useDate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [taskUuid, setTaskUuid] = useState(periods[0]?.taskUuid);
  const [collection, setCollection] = useState<TreeSpeciesCollection>(DEFAULT_COLLECTION);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);

  const period = periods.find(item => item.taskUuid === taskUuid) ?? periods[0];
  const collectionOptions = useSiteReportTreeCollections(period?.frameworkKey ?? null);
  const selectedCollection = collectionOptions.some(({ value }) => value === collection)
    ? collection
    : (collectionOptions[0]?.value as TreeSpeciesCollection | undefined) ?? DEFAULT_COLLECTION;

  const periodItems = useMemo(
    () =>
      periods.map(({ taskUuid, dueAt }) => {
        const year = getIsoYear(dueAt);
        const month = getIsoMonth(dueAt);
        return {
          value: taskUuid,
          label:
            year == null || month == null
              ? t("Unscheduled")
              : format(new Date(Number(year), Number(month) - 1, 1), "MMMM yyyy")
        };
      }),
    [format, periods, t]
  );

  const handleClose = useCallback(() => onOpenChange(false), [onOpenChange]);

  const selectFile = useCallback(
    (selected: File | undefined) => {
      if (selected == null) return;
      if (!selected.name.toLowerCase().endsWith(".csv")) {
        setFileError(t("Please upload a CSV file."));
        return;
      }
      if (selected.size > TREE_SPECIES_UPLOAD_LIMIT_BYTES) {
        setFileError(t("The file is larger than {limit} MB.", { limit: TREE_SPECIES_UPLOAD_LIMIT_MB }));
        return;
      }
      setFileError(null);
      setFile(selected);
    },
    [t]
  );

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      selectFile(event.target.files?.[0]);
      event.target.value = "";
    },
    [selectFile]
  );

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragging(false);
      selectFile(event.dataTransfer.files[0]);
    },
    [selectFile]
  );

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragging(false), []);

  const handlePeriodChange = useCallback(([value]: string[]) => setTaskUuid(value), []);

  const handleCollectionChange = useCallback(
    (_name: string, value: string) => setCollection(value as TreeSpeciesCollection),
    []
  );

  const openFilePicker = useCallback(() => fileInputRef.current?.click(), []);

  const downloadTemplate = useCallback(async () => {
    if (period == null) return;
    try {
      await treeBulkImportCsvGet.downloadFile({
        pathParams: { uuid: period.taskUuid },
        queryParams: { collection: selectedCollection }
      });
    } catch (error) {
      Log.error("Failed to download the tree species CSV template", error);
    }
  }, [period, selectedCollection]);

  const uploadCsv = useUploadCsv({ pathParams: { uuid: period?.taskUuid ?? "" } });
  const handleUpload = useCallback(() => {
    if (file == null || period == null) return;
    const formData = new FormData();
    formData.append("uploadFile", file);
    setIsUploading(true);
    uploadCsv(
      { collection: selectedCollection, formData },
      {
        onSuccess: ({ data }) => {
          setIsUploading(false);
          setResult({ fileName: file.name, errors: toTreeSpeciesUploadErrors(t, data?.attributes?.warnings ?? []) });
          refreshSiteReports(period.siteReportUuids).catch(error =>
            Log.error("Failed to refresh site reports after a tree species upload", error)
          );
        },
        onError: error => {
          setIsUploading(false);
          setFileError(
            (isTranslatableError(error) ? getErrorMessages(t, error.code, error.variables)?.message : undefined) ??
              error.message
          );
        }
      }
    );
  }, [file, period, selectedCollection, t, uploadCsv]);

  const handleUploadCorrected = useCallback(() => {
    setFile(null);
    setResult(null);
  }, []);

  const note = (
    <InlineMessage
      variant="info-grey"
      size="full-width"
      label={
        <Text textStyle="300" color="neutral.800">
          {t(
            "Note: After your tree species data is saved, you must still fill in any other required fields in your site reports before submitting."
          )}
        </Text>
      }
    />
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="medium"
      width="40rem"
      contentPadding={false}
      header={
        <Text textStyle="400-bold" color="neutral.800">
          {t("Add Tree Species to Site Reports")}
        </Text>
      }
      content={
        result != null ? (
          <>
            <Box borderBottomWidth="0.0625rem" borderColor="neutral.300">
              <TreeSpeciesUploadResult
                fileName={result.fileName}
                errors={result.errors}
                onUploadCorrected={handleUploadCorrected}
              />
            </Box>
            <Box px={6} py={3}>
              {note}
            </Box>
          </>
        ) : (
          <Flex direction="column" gap={6} p={6}>
            <SelectInput
              label={t("Reporting period")}
              caption={t("The most recent reporting period is selected by default.")}
              required
              items={periodItems}
              value={period == null ? [] : [period.taskUuid]}
              onChange={handlePeriodChange}
            />
            <UploadStep
              step={1}
              title={t("{bold} you will add to your reports.", {
                bold: <BoldText>{t("Select the type of data")}</BoldText>
              })}
            >
              <RadioButtonGroup
                name="tree-species-collection"
                value={selectedCollection}
                onChange={handleCollectionChange}
                options={collectionOptions}
              />
            </UploadStep>
            <UploadStep
              step={2}
              title={t(
                "{bold} The template will include a row for each tree species previously associated with your project, and a column for each site report that you have not yet submitted.",
                { bold: <BoldText>{t("Download a template.")}</BoldText> }
              )}
            >
              <Box>
                <Button variant="secondary" size="small" onClick={downloadTemplate}>
                  {t("Download CSV template")}
                </Button>
              </Box>
            </UploadStep>
            <UploadStep
              step={3}
              title={t(
                "{bold}, per site. You can add new rows for species not previously included in your project (please use the species scientific name if possible). Save your changes.",
                { bold: <BoldText>{t("Fill in your planting numbers for each species")}</BoldText> }
              )}
            />
            <UploadStep
              step={4}
              title={t(
                "Return to this modal and {bold}. You’ll see a confirmation message that your numbers have been saved to the correct site reports, and the system will flag if you need to make any corrections.",
                { bold: <BoldText>{t("upload your CSV")}</BoldText> }
              )}
            >
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" hidden onChange={handleFileChange} />
              <Flex
                direction="column"
                gap={5}
                alignItems="center"
                justifyContent="center"
                py={4}
                bg={isDragging ? "primary.100" : "neutral.200"}
                transition="background-color 0.15s ease-in-out"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
              >
                <Flex direction="column" alignItems="center">
                  <Text textStyle="400" color="neutral.900">
                    {t("Drag and drop your CSV file here or")}
                  </Text>
                  <Button leftIcon={<UploadIcon />} variant="borderless" onClick={openFilePicker}>
                    {t("Click to upload")}
                  </Button>
                </Flex>
                {file != null && (
                  <Box bg="neutral.300" px={5} py={2} rounded="md" maxW="full">
                    <Text textStyle="200-bold" color="primary.800" lineClamp={1}>
                      {file.name}
                    </Text>
                  </Box>
                )}
                {fileError != null && (
                  <Flex direction="column" alignItems="center" px={4} textAlign="center">
                    <Text textStyle="300-bold" color="error.900">
                      {fileError}
                    </Text>
                    <Text textStyle="300" color="neutral.700">
                      {t("Please try again with another CSV file.")}
                    </Text>
                  </Flex>
                )}
                <Flex direction="column" alignItems="center">
                  <Text textStyle="300" color="neutral.700">
                    {t("Accepted format: CSV.")}
                  </Text>
                  <Text textStyle="300" color="neutral.700">
                    {t("Upload size limit: {limit}.", {
                      limit: (
                        <Text as="span" textStyle="300-bold">
                          {t("{limit} MB", { limit: TREE_SPECIES_UPLOAD_LIMIT_MB })}
                        </Text>
                      )
                    })}
                  </Text>
                </Flex>
              </Flex>
            </UploadStep>
            {note}
          </Flex>
        )
      }
      footer={
        result != null ? (
          <ButtonGroup
            className="!px-6"
            borderColor="transparent"
            groups={[{ id: "close", buttons: [{ variant: "secondary", children: t("Close"), onClick: handleClose }] }]}
          />
        ) : (
          <ButtonGroup
            buttons={[
              { id: "cancel", variant: "secondary", children: t("Cancel"), onClick: handleClose },
              {
                id: "upload",
                children: isUploading ? t("Uploading...") : t("Upload CSV"),
                disabled: file == null || isUploading,
                onClick: handleUpload
              }
            ]}
          />
        )
      }
    />
  );
};

export default TreeSpeciesUploadModal;
