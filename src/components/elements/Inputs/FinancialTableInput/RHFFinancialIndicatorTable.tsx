import { Cell, Row } from "@tanstack/react-table";
import { useT } from "@transifex/react";
import React, {
  forwardRef,
  PropsWithChildren,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from "react";
import { useResourceContext } from "react-admin";
import { useParams } from "react-router-dom";

import { DataMutationCallback, useTableData } from "@/components/elements/Inputs/FinancialTableInput/useTableData";
import LoadingContainer from "@/components/generic/Loading/LoadingContainer";
import { deleteMedia, fileUploadOptions, prepareFileForUpload, useUploadFile } from "@/connections/Media";
import { useNotificationContext } from "@/context/notification.provider";
import {
  useFieldsProvider,
  useFormModelUuid,
  useShowValidationErrors,
  useWizardOrgFormDetails,
  useWizardSubmissionUuid
} from "@/context/wizardForm.provider";
import { isTranslatableError } from "@/generated/v3/utils";
import { normalizedFormData } from "@/helpers/customForms";
import { useFiles } from "@/hooks/useFiles";
import { useFormUpdate, useSubmissionUpdate } from "@/hooks/useFormUpdate";
import { useRouter } from "@/router/useRouter";
import { UploadedFile } from "@/types/common";
import { toArray } from "@/utils/array";
import { getErrorMessages } from "@/utils/errors";
import {
  formatFinancialAmount,
  getCurrencySymbolPrefix,
  getLocaleForIsoCurrency,
  parseFinancialAmountInput
} from "@/utils/financialReport";

import Table from "../../Table/Table";
import Text from "../../Text/Text";
import FileInput from "../FileInput/FileInput";
import Input from "../Input/Input";
import InputWrapper from "../InputElements/InputWrapper";
import TextArea from "../textArea/TextArea";
import FinancialTableInput, { FinancialTableInputProps } from "./FinancialTableInput";
import {
  CURRENT_RATIO_COLUMNS,
  DOCUMENTATION_COLUMNS,
  DocumentationData,
  EXCHANGE_RATE_COLUMNS,
  FinancialIndicatorTableData,
  FinancialQuestionGroup,
  FinancialRow,
  ForProfitAnalysisData,
  getFinancialQuestionGroups,
  HandleChangePayload,
  hasRequiredDocumentationFiles,
  NON_PROFILE_ANALYSIS_COLUMNS,
  PROFIT_ANALYSIS_COLUMNS,
  REVENUE_ANALYSIS_COLUMNS,
  RHFFinancialIndicatorsDataTableProps,
  useDebouncedChange
} from "./types";

type SelectFileContext = {
  uuid: string;
  collection: string;
  year: number;
  field: string;
  rowIndex: number;
};

const handleChange = <K extends keyof FinancialIndicatorTableData>(
  type: K,
  { value, row, cell }: HandleChangePayload,
  updateData: (mutator: DataMutationCallback) => void,
  columnMap: string[],
  selectCurrency?: any
) => {
  const columnKey = columnMap[cell];

  if (!columnKey || row < 0) return;

  updateData(current => {
    const updatedRow = { ...current[type][row], [columnKey]: value } as FinancialIndicatorTableData[K][number];

    const lowerKeys = Object.keys(updatedRow).map(k => k.toLowerCase());

    if (lowerKeys.includes("revenue") && lowerKeys.includes("expenses") && lowerKeys.includes("profit")) {
      const revenue = Number(updatedRow.revenue ?? 0);
      const expenses = Number(updatedRow.expenses ?? 0);
      const iso = String(selectCurrency ?? "");
      const sym = getCurrencySymbolPrefix(iso);
      const profitNum = revenue - expenses;
      const num = formatFinancialAmount(profitNum, iso);
      updatedRow.profit = sym ? `${sym} ${num}` : num;
    }

    if (lowerKeys.includes("currentassets") && lowerKeys.includes("currentliabilities")) {
      const assets = Number(updatedRow.currentAssets ?? 0);
      const liabilities = Number(updatedRow.currentLiabilities ?? 0);
      const iso = String(selectCurrency ?? "");
      updatedRow.currentRatio =
        liabilities !== 0 ? (assets / liabilities).toLocaleString(getLocaleForIsoCurrency(iso)) : "0";
    }

    const updatedType = [...current[type]];
    updatedType[row] = updatedRow;
    return { ...current, [type]: updatedType };
  });
};

/**
 * @param props PropsWithChildren<RHFFinancialIndicatorsDataTableProps>
 * @returns React Hook Form Ready FinancialIndicator Component
 */
const RHFFinancialIndicatorsDataTable = forwardRef(
  (props: PropsWithChildren<RHFFinancialIndicatorsDataTableProps>, ref) => {
    const t = useT();
    const router = useRouter();
    const { id } = useParams<"id">();
    const { files, addFile, removeFile } = useFiles(true);
    const { collection, required, error } = props;
    const { groups, isLegacy } = useMemo(() => getFinancialQuestionGroups(collection), [collection]);
    // The exchange rate has its own question now; only the legacy question keeps it on the documentation rows.
    const documentationColumnKeys = useMemo(
      () => (isLegacy ? DOCUMENTATION_COLUMNS : DOCUMENTATION_COLUMNS.filter(key => key !== "exchangeRate")),
      [isLegacy]
    );
    const orgDetails = useWizardOrgFormDetails();
    const showValidationErrors = useShowValidationErrors();
    const fieldsProvider = useFieldsProvider();
    const financialReportUuid = useFormModelUuid("financialReports");
    const submissionUuid = useWizardSubmissionUuid();
    const { updateEntityAnswers, entityAnswersUpdating } = useFormUpdate(
      financialReportUuid != null ? "financialReports" : undefined,
      financialReportUuid
    );
    const { updateSubmission, submissionUpdating } = useSubmissionUpdate(submissionUuid);
    const resource = useResourceContext();

    const [resetTable, setResetTable] = useState(0);
    const { openNotification } = useNotificationContext();

    const { data, updateData, selectCurrency } = useTableData(props);
    const isSaving = entityAnswersUpdating || submissionUpdating;
    const isSavingRef = useRef(isSaving);
    isSavingRef.current = isSaving;
    const didPersistRef = useRef(false);
    const persistPromiseRef = useRef<Promise<void> | null>(null);
    const saveWaitersRef = useRef<
      {
        resolve: () => void;
        reject: (error: Error) => void;
        sawSaving: boolean;
        timeoutId: ReturnType<typeof setTimeout>;
      }[]
    >([]);

    useEffect(() => {
      saveWaitersRef.current = saveWaitersRef.current.filter(waiter => {
        if (isSaving) {
          waiter.sawSaving = true;
          return true;
        }
        if (!waiter.sawSaving) return true;
        clearTimeout(waiter.timeoutId);
        waiter.resolve();
        return false;
      });
    }, [isSaving]);

    useEffect(
      () => () => {
        saveWaitersRef.current.forEach(waiter => clearTimeout(waiter.timeoutId));
        saveWaitersRef.current = [];
      },
      []
    );

    const waitForFormSave = useCallback((requireSaving: boolean) => {
      return new Promise<void>((resolve, reject) => {
        if (!requireSaving && !isSavingRef.current) {
          resolve();
          return;
        }

        const waiter = {
          resolve,
          reject,
          sawSaving: isSavingRef.current,
          timeoutId: setTimeout(() => {
            saveWaitersRef.current = saveWaitersRef.current.filter(current => current !== waiter);
            reject(new Error("Timed out waiting for form save."));
          }, 20000)
        };
        saveWaitersRef.current.push(waiter);
      });
    }, []);

    const persistFinancialIndicatorAnswers = useCallback(async () => {
      if (didPersistRef.current) return;
      if (persistPromiseRef.current != null) return persistPromiseRef.current;
      const formHook = props.formHook;
      if (formHook == null) return;

      persistPromiseRef.current = (async () => {
        const answers = normalizedFormData(formHook.getValues(), fieldsProvider);
        await waitForFormSave(false);
        if (financialReportUuid != null) updateEntityAnswers({ answers });
        else if (submissionUuid != null) updateSubmission({ answers });
        else throw new Error("Unable to save financial indicators before upload.");
        await waitForFormSave(true);
        didPersistRef.current = true;
      })().finally(() => {
        persistPromiseRef.current = null;
      });

      return persistPromiseRef.current;
    }, [
      fieldsProvider,
      financialReportUuid,
      props.formHook,
      submissionUuid,
      updateEntityAnswers,
      updateSubmission,
      waitForFormSave
    ]);

    // UUID is filled in with override in the call to uploadFile
    const uploadFile = useUploadFile({
      pathParams: { entity: "financialIndicators", collection: "documentation", uuid: "" }
    });

    const setDocumentationData = useCallback(
      (callback: (prev: DocumentationData[]) => DocumentationData[]) => {
        updateData(previous => ({ ...previous, documentationData: callback(previous.documentationData) }));
      },
      [updateData]
    );

    const onSelectFile = useCallback(
      async (file: File, context: SelectFileContext) => {
        const fileObject: Partial<UploadedFile> = {
          collectionName: "documentation",
          size: file.size,
          fileName: file.name,
          mimeType: file.type,
          rawFile: file,
          uploadState: {
            isLoading: true
          }
        };

        addFile(fileObject);
        setDocumentationData(prev => {
          const updated = [...prev];
          const row = { ...updated[context.rowIndex] };
          const prevFiles = (row[context.field] ?? []) as UploadedFile[];

          row[context.field] = [...prevFiles, fileObject as UploadedFile];
          updated[context.rowIndex] = row;
          return updated;
        });

        const updateDocumentation = (updateFile: Partial<UploadedFile>) => {
          setDocumentationData(previous =>
            previous?.map(row => {
              row.documentation = row.documentation.map(rowFile =>
                rowFile.fileName === file.name && rowFile.uuid == null ? { ...rowFile, ...updateFile } : rowFile
              );
              return row;
            })
          );
        };

        try {
          await persistFinancialIndicatorAnswers();
        } catch (error) {
          const errorMessage =
            typeof error === "object" && error != null && "message" in error && typeof error.message === "string"
              ? error.message
              : t("UPLOAD ERROR: An error occurred during upload. Please try again or upload a smaller file.");
          const errorFile: Partial<UploadedFile> = {
            ...fileObject,
            uploadState: { isLoading: false, isSuccess: false, error: errorMessage }
          };
          addFile(errorFile);
          updateDocumentation(errorFile);
          openNotification("error", t("Error uploading file"), errorMessage);
          return;
        }

        uploadFile(await prepareFileForUpload(file), {
          ...fileUploadOptions(file, "documentation", {
            onSuccess: successFile => {
              addFile(successFile);
              updateDocumentation(successFile);
            },

            onError: (errorFile, errorMessage) => {
              addFile(errorFile);
              updateDocumentation(errorFile);
              openNotification("error", t("Error uploading file"), errorMessage);
            },

            getErrorMessage: error =>
              isTranslatableError(error)
                ? getErrorMessages(t, error.code, { ...error.variables, label: "Financial Indicator files" }).message
                : t("UPLOAD ERROR: An error occurred during upload. Please try again or upload a smaller file.")
          }),
          urlVariablesOverride: { pathParams: { uuid: context.uuid } }
        });
      },
      [addFile, persistFinancialIndicatorAnswers, openNotification, setDocumentationData, t, uploadFile]
    );

    const onDeleteFile = useCallback(
      (file: Partial<UploadedFile>) => {
        if (file.uuid) {
          addFile({
            ...file,
            uploadState: {
              isLoading: false,
              isSuccess: false,
              isDeleting: true
            }
          });
          deleteMedia(file.uuid);
        } else if (file.fileName) {
          removeFile(file);
        }
      },
      [addFile, removeFile]
    );

    const handleDeleteFile = useCallback(
      (fileToDelete: Partial<UploadedFile>, context: any) => {
        onDeleteFile(fileToDelete);
        setDocumentationData(prev => {
          const updated = [...prev];
          const row = { ...updated[context.rowIndex] };
          const prevFiles = (row[context.field] ?? []) as UploadedFile[];

          row[context.field] = prevFiles.filter(file => file.uuid !== fileToDelete.uuid);

          updated[context.rowIndex] = row;
          return updated;
        });
      },
      [onDeleteFile, setDocumentationData]
    );

    const forProfitAnalysisColumns = useMemo(
      () => [
        {
          header: t("Year"),
          accessorKey: "year",
          enableSorting: false,
          meta: {
            width: "15%"
          }
        },
        {
          header: t("Revenue"),
          accessorKey: "revenue",
          enableSorting: false,
          cell: ({ cell, row }: { cell: Cell<FinancialRow, unknown>; row: Row<FinancialRow> }) => {
            const visibleCells = row.getVisibleCells();
            const columnOrderIndex = visibleCells.findIndex(
              (c: Cell<FinancialRow, unknown>) => c.column.id === cell.column.id
            );
            const columnKey = PROFIT_ANALYSIS_COLUMNS[columnOrderIndex];
            const [tempValue, setTempValue] = useState(() =>
              formatFinancialAmount(
                Number((data.forProfitAnalysisData[row.index] as ForProfitAnalysisData)?.[columnKey] ?? 0),
                String(selectCurrency)
              )
            );

            useDebouncedChange({
              value: tempValue,
              onDebouncedChange: value => {
                const parsed = parseFinancialAmountInput(String(value), String(selectCurrency));
                if (parsed === null && String(value).trim() === "") return;
                if (parsed === null) return;
                handleChange(
                  "forProfitAnalysisData",
                  { value: parsed, row: row.index, cell: columnOrderIndex },
                  updateData,
                  PROFIT_ANALYSIS_COLUMNS,
                  selectCurrency
                );
              }
            });

            return (
              <InputWrapper>
                <div className="border-light flex h-fit items-center justify-between rounded-lg border py-2 px-2.5 hover:border-primary hover:shadow-input">
                  <div className="flex items-center gap-2">
                    {getCurrencySymbolPrefix(String(selectCurrency))}
                    <Input
                      type="text"
                      inputMode="decimal"
                      variant="secondary"
                      className="border-none !p-0"
                      name={`row-${row.index}-${columnKey}`}
                      value={tempValue}
                      onChange={e => {
                        setTempValue(e.target.value);
                        if (e.target.value.trim() === "") {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        const parsed = parseFinancialAmountInput(e.target.value, String(selectCurrency));
                        if (parsed === null) {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        props.formHook?.clearErrors(props.name);
                      }}
                    />
                  </div>
                  <span className="text-13">{selectCurrency}</span>
                </div>
              </InputWrapper>
            );
          }
        },
        {
          header: t("Expenses"),
          accessorKey: "expenses",
          enableSorting: false,
          cell: ({ cell, row }: { cell: Cell<FinancialRow, unknown>; row: Row<FinancialRow> }) => {
            const visibleCells = row.getVisibleCells();
            const columnOrderIndex = visibleCells.findIndex(
              (c: Cell<FinancialRow, unknown>) => c.column.id === cell.column.id
            );
            const columnKey = PROFIT_ANALYSIS_COLUMNS[columnOrderIndex];

            const [tempValue, setTempValue] = useState(() =>
              formatFinancialAmount(
                Number(data.forProfitAnalysisData[row.index]?.[columnKey] ?? 0),
                String(selectCurrency)
              )
            );

            useDebouncedChange({
              value: tempValue,
              onDebouncedChange: value => {
                const parsed = parseFinancialAmountInput(String(value), String(selectCurrency));
                if (parsed === null && String(value).trim() === "") return;
                if (parsed === null) return;
                handleChange(
                  "forProfitAnalysisData",
                  { value: parsed, row: row.index, cell: columnOrderIndex },
                  updateData,
                  PROFIT_ANALYSIS_COLUMNS,
                  selectCurrency
                );
              }
            });

            return (
              <InputWrapper>
                <div className="border-light flex h-fit items-center justify-between rounded-lg border py-2 px-2.5 hover:border-primary hover:shadow-input">
                  <div className="flex items-center gap-2">
                    {getCurrencySymbolPrefix(String(selectCurrency))}
                    <Input
                      type="text"
                      inputMode="decimal"
                      variant="secondary"
                      className="border-none !p-0"
                      name={`row-${row.index}-${columnKey}`}
                      value={tempValue}
                      onChange={e => {
                        setTempValue(e.target.value);
                        if (e.target.value.trim() === "") {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        const parsed = parseFinancialAmountInput(e.target.value, String(selectCurrency));
                        if (parsed === null) {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        props.formHook?.clearErrors(props.name);
                      }}
                    />
                  </div>
                  <span className="text-13">{selectCurrency}</span>
                </div>
              </InputWrapper>
            );
          }
        },
        {
          header: t("Net Profit"),
          accessorKey: "profit",
          enableSorting: false,
          meta: {
            width: "22.5%"
          },
          cell: ({ row }: { row: { original: { profit: string | number } } }) => (
            <Text variant="text-14-semibold">{row.original.profit}</Text>
          )
        }
      ],
      [data.forProfitAnalysisData, props.formHook, props.name, selectCurrency, t, updateData]
    );

    // A table of one currency amount per year (budget, standalone revenue).
    const getSingleAmountColumns = useCallback(
      (
        sectionKey: "nonProfitAnalysisData" | "revenueAnalysisData",
        rows: FinancialRow[],
        columns: string[],
        header: string
      ) => [
        {
          header: t("Year"),
          accessorKey: "year",
          enableSorting: false,
          meta: {
            width: "15%"
          }
        },
        {
          header,
          accessorKey: columns[1],
          enableSorting: false,
          cell: ({ cell, row }: { cell: Cell<FinancialRow, unknown>; row: Row<FinancialRow> }) => {
            const visibleCells = row.getVisibleCells();
            const columnOrderIndex = visibleCells.findIndex(
              (c: Cell<FinancialRow, unknown>) => c.column.id === cell.column.id
            );
            const columnKey = columns[columnOrderIndex];

            const [tempValue, setTempValue] = useState(() =>
              formatFinancialAmount(Number(rows[row.index]?.[columnKey] ?? 0), String(selectCurrency))
            );

            useDebouncedChange({
              value: tempValue,
              onDebouncedChange: value => {
                const parsed = parseFinancialAmountInput(String(value), String(selectCurrency));
                if (parsed === null && String(value).trim() === "") return;
                if (parsed === null) return;
                handleChange(
                  sectionKey,
                  { value: parsed, row: row.index, cell: columnOrderIndex },
                  updateData,
                  columns,
                  selectCurrency
                );
              }
            });

            return (
              <InputWrapper>
                <div className="border-light flex h-fit items-center justify-between rounded-lg border py-2 px-2.5 hover:border-primary hover:shadow-input">
                  <div className="flex items-center gap-2">
                    {getCurrencySymbolPrefix(String(selectCurrency))}
                    <Input
                      type="text"
                      inputMode="decimal"
                      variant="secondary"
                      className="border-none !p-0"
                      name={`row-${row.index}-${columnKey}`}
                      value={tempValue}
                      onChange={e => {
                        setTempValue(e.target.value);
                        if (e.target.value.trim() === "") {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        const parsed = parseFinancialAmountInput(e.target.value, String(selectCurrency));
                        if (parsed === null) {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        props.formHook?.clearErrors(props.name);
                      }}
                    />
                  </div>
                  <span className="text-13">{selectCurrency}</span>
                </div>
              </InputWrapper>
            );
          }
        }
      ],
      [props.formHook, props.name, selectCurrency, t, updateData]
    );

    const nonProfitAnalysisColumns = useMemo(
      () =>
        getSingleAmountColumns(
          "nonProfitAnalysisData",
          data.nonProfitAnalysisData,
          NON_PROFILE_ANALYSIS_COLUMNS,
          t("Budget")
        ),
      [data.nonProfitAnalysisData, getSingleAmountColumns, t]
    );

    const revenueAnalysisColumns = useMemo(
      () =>
        getSingleAmountColumns("revenueAnalysisData", data.revenueAnalysisData, REVENUE_ANALYSIS_COLUMNS, t("Revenue")),
      [data.revenueAnalysisData, getSingleAmountColumns, t]
    );

    const currentRatioColumns = useMemo(
      () => [
        {
          header: t("Year"),
          accessorKey: "year",
          enableSorting: false,
          meta: {
            width: "15%"
          }
        },
        {
          header: t("Current Assets"),
          accessorKey: "currentAssets",
          enableSorting: false,
          cell: ({ cell, row }: { cell: Cell<FinancialRow, unknown>; row: Row<FinancialRow> }) => {
            const visibleCells = row.getVisibleCells();
            const columnOrderIndex = visibleCells.findIndex(
              (c: Cell<FinancialRow, unknown>) => c.column.id === cell.column.id
            );
            const columnKey = CURRENT_RATIO_COLUMNS[columnOrderIndex];

            const [tempValue, setTempValue] = useState(() =>
              formatFinancialAmount(Number(data.currentRatioData[row.index]?.[columnKey] ?? 0), String(selectCurrency))
            );

            useDebouncedChange({
              value: tempValue,
              onDebouncedChange: value => {
                const parsed = parseFinancialAmountInput(String(value), String(selectCurrency));
                if (parsed === null && String(value).trim() === "") return;
                if (parsed === null) return;
                handleChange(
                  "currentRatioData",
                  { value: parsed, row: row.index, cell: columnOrderIndex },
                  updateData,
                  CURRENT_RATIO_COLUMNS,
                  selectCurrency
                );
              }
            });

            return (
              <InputWrapper>
                <div className="border-light flex h-fit items-center justify-between rounded-lg border py-2 px-2.5 hover:border-primary hover:shadow-input">
                  <div className="flex items-center gap-2">
                    {getCurrencySymbolPrefix(String(selectCurrency))}
                    <Input
                      type="text"
                      inputMode="decimal"
                      variant="secondary"
                      className="border-none !p-0"
                      name={`row-${row.index}-${columnKey}`}
                      value={tempValue}
                      onChange={e => {
                        setTempValue(e.target.value);
                        if (e.target.value.trim() === "") {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        const parsed = parseFinancialAmountInput(e.target.value, String(selectCurrency));
                        if (parsed === null) {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        props.formHook?.clearErrors(props.name);
                      }}
                    />
                  </div>
                  <span className="text-13">{selectCurrency}</span>
                </div>
              </InputWrapper>
            );
          }
        },
        {
          header: t("Current Liabilities"),
          accessorKey: "currentLiabilities",
          enableSorting: false,
          cell: ({ cell, row }: { cell: Cell<FinancialRow, unknown>; row: Row<FinancialRow> }) => {
            const visibleCells = row.getVisibleCells();
            const columnOrderIndex = visibleCells.findIndex(
              (c: Cell<FinancialRow, unknown>) => c.column.id === cell.column.id
            );
            const columnKey = CURRENT_RATIO_COLUMNS[columnOrderIndex];

            const [tempValue, setTempValue] = useState(() =>
              formatFinancialAmount(Number(data.currentRatioData[row.index]?.[columnKey] ?? 0), String(selectCurrency))
            );

            useDebouncedChange({
              value: tempValue,
              onDebouncedChange: value => {
                const parsed = parseFinancialAmountInput(String(value), String(selectCurrency));
                if (parsed === null && String(value).trim() === "") return;
                if (parsed === null) return;
                handleChange(
                  "currentRatioData",
                  { value: parsed, row: row.index, cell: columnOrderIndex },
                  updateData,
                  CURRENT_RATIO_COLUMNS,
                  selectCurrency
                );
              }
            });

            return (
              <InputWrapper>
                <div className="border-light flex h-fit items-center justify-between rounded-lg border py-2 px-2.5 hover:border-primary hover:shadow-input">
                  <div className="flex items-center gap-2">
                    {getCurrencySymbolPrefix(String(selectCurrency))}
                    <Input
                      type="text"
                      inputMode="decimal"
                      variant="secondary"
                      className="border-none !p-0"
                      name={`row-${row.index}-${columnKey}`}
                      value={tempValue}
                      onChange={e => {
                        setTempValue(e.target.value);
                        if (e.target.value.trim() === "") {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        const parsed = parseFinancialAmountInput(e.target.value, String(selectCurrency));
                        if (parsed === null) {
                          props.formHook?.setError(props.name, { type: "manual", message: "This field is required" });
                          return;
                        }
                        props.formHook?.clearErrors(props.name);
                      }}
                    />
                  </div>
                  <span className="text-13">{selectCurrency}</span>
                </div>
              </InputWrapper>
            );
          }
        },
        {
          header: t("Current Ratio"),
          accessorKey: "currentRatio",
          enableSorting: false,
          meta: {
            width: "22.5%"
          },
          cell: ({ row }: { row: { original: { currentRatio: string | number } } }) => (
            <Text variant="text-14-semibold">{row.original.currentRatio}</Text>
          )
        }
      ],
      [data.currentRatioData, props.formHook, props.name, selectCurrency, t, updateData]
    );

    const documentationColumns = useMemo(
      () => [
        {
          header: t("Year"),
          accessorKey: "year",
          enableSorting: false
        },
        {
          header: t("Description"),
          accessorKey: "description",
          enableSorting: false,
          meta: {
            style: { width: "60%", minWidth: "300px" }
          },
          cell: ({ cell, row }: { cell: Cell<FinancialRow, unknown>; row: Row<FinancialRow> }) => {
            const visibleCells = row.getVisibleCells();
            const columnOrderIndex = visibleCells.findIndex(
              (c: Cell<FinancialRow, unknown>) => c.column.id === cell.column.id
            );
            const columnKey = documentationColumnKeys[columnOrderIndex];

            const [tempValue, setTempValue] = useState<string>(
              (data.documentationData[row.index]?.[columnKey] as string) ?? ""
            );

            const hasFocus = useRef(false);

            useEffect(() => {
              if (!hasFocus.current) {
                setTempValue((data.documentationData[row.index]?.[columnKey] as string) ?? "");
              }
              // eslint-disable-next-line react-hooks/exhaustive-deps
            }, [data.documentationData, row.index, columnKey]);

            const handleFocus = () => {
              hasFocus.current = true;
            };

            const handleBlur = () => {
              hasFocus.current = false;
              const previousValue = data.documentationData[row.index]?.[columnKey] ?? "";
              if (tempValue !== previousValue) {
                handleChange(
                  "documentationData",
                  { value: tempValue, row: row.index, cell: columnOrderIndex },
                  updateData,
                  documentationColumnKeys
                );
              }
            };

            return (
              <TextArea
                name={`row-${row.index}-${columnKey}`}
                className="hover:border-primary hover:shadow-input"
                placeholder="Add description here"
                rows={2}
                value={tempValue}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onChange={e => setTempValue(e.target.value)}
                data-sync-blur="documentation"
              />
            );
          }
        },
        {
          header: t("USD Exchange Rate"),
          accessorKey: "exchangeRate",
          enableSorting: false,
          cell: ({ cell, row }: { cell: Cell<FinancialRow, unknown>; row: Row<FinancialRow> }) => {
            const visibleCells = row.getVisibleCells();
            const columnOrderIndex = visibleCells.findIndex(
              (c: Cell<FinancialRow, unknown>) => c.column.id === cell.column.id
            );
            const columnKey = documentationColumnKeys[columnOrderIndex];
            const [tempValue, setTempValue] = useState(
              (data.documentationData[row.index]?.[columnKey] as number | string) ?? ""
            );
            const hasFocus = useRef(false);

            useEffect(() => {
              if (!hasFocus.current) {
                setTempValue((data.documentationData[row.index]?.[columnKey] as number) ?? "");
              }
              // eslint-disable-next-line react-hooks/exhaustive-deps
            }, [data.documentationData, row.index, columnKey]);

            const handleFocus = () => {
              hasFocus.current = true;
            };

            const handleBlur = () => {
              hasFocus.current = false;
              const previousValue = data.documentationData[row.index]?.[columnKey] ?? "";
              if (tempValue !== previousValue) {
                if (tempValue === 0 || tempValue === null || tempValue === "") {
                  handleChange(
                    "documentationData",
                    { value: null, row: row.index, cell: columnOrderIndex },
                    updateData,
                    documentationColumnKeys
                  );
                  return;
                }
                handleChange(
                  "documentationData",
                  { value: tempValue, row: row.index, cell: columnOrderIndex },
                  updateData,
                  documentationColumnKeys
                );
              }
            };

            return (
              <Input
                type="number"
                name={`row-${row.index}-${columnKey}`}
                className="h-fit min-h-min hover:border-primary hover:shadow-input"
                placeholder="e.g. 6.97"
                value={tempValue === null ? "" : tempValue}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onChange={e => setTempValue(e.target.value)}
                data-sync-blur="documentation"
              />
            );
          }
        },
        {
          header: t("Financial Documents"),
          accessorKey: "documentation",
          enableSorting: false,
          cell: ({ cell, row }: { cell: Cell<FinancialRow, unknown>; row: Row<FinancialRow> }) => {
            const visibleCells = row.getVisibleCells();
            const columnOrderIndex = visibleCells.findIndex(
              (c: Cell<FinancialRow, unknown>) => c.column.id === cell.column.id
            );
            const columnKey = documentationColumnKeys[columnOrderIndex];
            const rowIndex = row.index;

            const files = toArray(data.documentationData[rowIndex]?.[columnKey] as UploadedFile | UploadedFile[]);

            const hasDocumentationEntry = data.documentationData[rowIndex]?.year === row.original.year;
            const showError =
              required === true &&
              showValidationErrors &&
              hasDocumentationEntry &&
              !hasRequiredDocumentationFiles(files, { includePending: true });

            const handleSelectFile = async (file: File) => {
              await onSelectFile(file, {
                uuid: row.id,
                collection: "documentation",
                year: row.original.year,
                field: columnKey,
                rowIndex
              });
            };

            return (
              <InputWrapper
                error={
                  showError
                    ? {
                        message: `Document upload is required for year ${row.original.year}. Please upload at least one supporting document.`,
                        type: "manual"
                      }
                    : undefined
                }
              >
                <LoadingContainer loading={!isNaN(Number(row.id))}>
                  <FileInput
                    key={rowIndex}
                    files={files}
                    onDelete={file =>
                      handleDeleteFile(file, {
                        collection: "documentation",
                        year: row.original.year,
                        field: columnKey,
                        rowIndex: row.index
                      })
                    }
                    onChange={newFiles => newFiles.forEach(handleSelectFile)}
                  />
                </LoadingContainer>
              </InputWrapper>
            );
          }
        }
      ],
      [
        data.documentationData,
        documentationColumnKeys,
        handleDeleteFile,
        onSelectFile,
        required,
        showValidationErrors,
        t,
        updateData
      ]
    );

    const visibleDocumentationColumns = useMemo(
      () => documentationColumns.filter(({ accessorKey }) => documentationColumnKeys.includes(accessorKey)),
      [documentationColumns, documentationColumnKeys]
    );

    const exchangeRateColumns = useMemo(
      () => [
        {
          header: t("Year"),
          accessorKey: "year",
          enableSorting: false,
          meta: {
            width: "15%"
          }
        },
        {
          header: t("USD Exchange Rate"),
          accessorKey: "exchangeRate",
          enableSorting: false,
          cell: ({ cell, row }: { cell: Cell<FinancialRow, unknown>; row: Row<FinancialRow> }) => {
            const visibleCells = row.getVisibleCells();
            const columnOrderIndex = visibleCells.findIndex(
              (c: Cell<FinancialRow, unknown>) => c.column.id === cell.column.id
            );
            const savedValue = data.exchangeRateData[row.index]?.exchangeRate ?? null;
            const [tempValue, setTempValue] = useState(savedValue == null ? "" : String(savedValue));
            const hasFocus = useRef(false);

            useEffect(() => {
              if (!hasFocus.current) setTempValue(savedValue == null ? "" : String(savedValue));
            }, [savedValue]);

            const handleBlur = () => {
              hasFocus.current = false;
              const value = tempValue.trim() === "" ? null : Number(tempValue);
              if (value !== savedValue) {
                handleChange(
                  "exchangeRateData",
                  { value, row: row.index, cell: columnOrderIndex },
                  updateData,
                  EXCHANGE_RATE_COLUMNS
                );
              }
            };

            return (
              <Input
                type="number"
                name={`row-${row.index}-exchangeRate`}
                className="h-fit min-h-min hover:border-primary hover:shadow-input"
                placeholder="e.g. 6.97"
                value={tempValue}
                onFocus={() => {
                  hasFocus.current = true;
                }}
                onBlur={handleBlur}
                onChange={e => setTempValue(e.target.value)}
                data-sync-blur="documentation"
              />
            );
          }
        }
      ],
      [data.exchangeRateData, t, updateData]
    );

    useEffect(() => {
      setResetTable(prev => prev + 1);
    }, [selectCurrency, files]);

    const isFundoFloraNonProfitOrEnterprise = useMemo(
      () => /fundo flora application.*(non[- ]?profit|enterprise)/i.test(orgDetails?.title ?? ""),
      [orgDetails?.title]
    );
    const isNonProfitOrganization = useMemo(() => orgDetails?.type === "non-profit-organization", [orgDetails?.type]);
    const isFinancialReport = useMemo(
      () => resource === "financialReport" || router.query.entityName == "financial-reports",
      [resource, router.query.entityName]
    );

    const syncDocumentationTable = useCallback(() => {
      const inputs = document.querySelectorAll('[data-sync-blur="documentation"]');
      inputs.forEach(input => {
        (input as HTMLElement).blur();
      });
    }, []);

    useImperativeHandle(ref, () => ({
      syncDocumentationTable
    }));

    // Each financial overview question holds a single table, with its label and description set on the form.
    if (!isLegacy) {
      const tables: Record<FinancialQuestionGroup, Pick<FinancialTableInputProps, "tableColumns" | "value">> = {
        budget: { tableColumns: nonProfitAnalysisColumns, value: data.nonProfitAnalysisData },
        "current-ratio": { tableColumns: currentRatioColumns, value: data.currentRatioData },
        documentation: { tableColumns: visibleDocumentationColumns, value: data.documentationData },
        "exchange-rate": { tableColumns: exchangeRateColumns, value: data.exchangeRateData },
        profit: { tableColumns: forProfitAnalysisColumns, value: data.forProfitAnalysisData },
        revenue: { tableColumns: revenueAnalysisColumns, value: data.revenueAnalysisData }
      };
      const { tableColumns, value } = tables[groups[0]];
      return (
        <InputWrapper
          label={props.label}
          required={props.required}
          containerClassName={props.containerClassName}
          description={props.description}
          inputId={id}
          feedbackRequired={props.feedbackRequired}
          error={error}
        >
          <div className="mb-10">
            <Table key={resetTable} columns={tableColumns} data={value} />
          </div>
        </InputWrapper>
      );
    }

    return (
      <InputWrapper
        label={props.label}
        required={props.required}
        containerClassName={props.containerClassName}
        description={props.description}
        inputId={id}
        feedbackRequired={props.feedbackRequired}
        error={error}
      >
        {collection?.includes("profit") && (
          <div className="mb-10">
            <FinancialTableInput
              resetTable={resetTable}
              label={t("Profit Analysis")}
              description={t(
                "Revenue is defined as the total amount of money your organization earns or receives during the financial period, before expenses are deducted. This may include sales income, service fees, grants, contracts, donations, or other sources of income.<br><br>Expenses are defined as the total costs your organization incurs during the financial period to operate and carry out its activities, including staff costs, operational costs, program costs, and taxes (if applicable).<br><br>Profit is defined as revenue minus expenses for the financial period.<br><br>Please ensure the numbers you input in this section match the audited financial statements uploaded below."
              )}
              tableColumns={forProfitAnalysisColumns}
              value={data.forProfitAnalysisData}
            />
          </div>
        )}
        {collection?.includes("budget") && (
          <div className="mb-10">
            <FinancialTableInput
              resetTable={resetTable}
              label={t("Budget Analysis")}
              description={t(
                isFundoFloraNonProfitOrEnterprise
                  ? "The budget represents the total amount of money allocated for the organization's operations and activities during the financial period. It includes all planned expenses for program services, administrative costs, and other operational needs.<br><br>Note that the budget denotes the amount of money managed by your organisation in the given year in Reais."
                  : "The budget represents the total amount of money allocated for the organization's operations and activities during the financial period. It includes all planned expenses for program services, administrative costs, and other operational needs."
              )}
              tableColumns={nonProfitAnalysisColumns}
              value={data.nonProfitAnalysisData}
            />
          </div>
        )}
        {collection?.includes("revenue") && (
          <div className="mb-10">
            <FinancialTableInput
              resetTable={resetTable}
              label={t("Revenue Analysis")}
              description={t(
                "Revenue is defined as the total amount of money your organization earns or receives during the financial period, before expenses are deducted. This may include sales income, service fees, grants, contracts, donations, or other sources of income.<br><br>Please ensure the numbers you input in this section match the audited financial statements uploaded below."
              )}
              tableColumns={revenueAnalysisColumns}
              value={data.revenueAnalysisData}
            />
          </div>
        )}
        {collection?.includes("current-ratio") && (
          <div className="mb-10">
            <FinancialTableInput
              resetTable={resetTable}
              label={t("Current Ratio")}
              description={t(
                "Current assets are defined as: Cash, accounts receivable, inventory, and other assets that are expected to be converted to cash within one year.Current liabilities are defined as: Accounts payable, short-term debt, and other obligations due within one year.Current ratio is defined as: Current assets divided by current liabilities. A ratio above 1.0 indicates the company can pay its short-term obligations."
              )}
              tableColumns={currentRatioColumns}
              value={data.currentRatioData}
            />
          </div>
        )}
        <div className="mb-10">
          <FinancialTableInput
            resetTable={resetTable}
            label={t("Documentation")}
            description={t(
              isFinancialReport
                ? "Please upload audited financial statements for each year requested. If audited financial statements are not available for a given year, please contact your Portfolio Manager before submitting an alternative document.<br><br>We prefer financial statements in a spreadsheet format (.csv, .xls, etc.) or PDF files. Please do not submit files in any other format. Financial statements must reflect your organization’s full expenses for the year."
                : isFundoFloraNonProfitOrEnterprise || isNonProfitOrganization
                ? "Please provide audited financial statements for each year’s financial data and add any relevant notes or context about your financial position, especially if there are discrepancies between years. We prefer financial statements in a spreadsheet format (.csv, .xls, etc.) or .PDF files. Do not submit files in any other format. Financial statements must detail your entire organisation's expenses."
                : "Please provide audited financial statements for each year's financial data and add any relevant notes or context about your financial position. If you do not have audited financial records at the time of reporting, you may use unaudited management accounts. However, in the next reporting cycle, you will be required to submit your audited statements."
            )}
            tableColumns={documentationColumns}
            value={data.documentationData}
          />
        </div>
      </InputWrapper>
    );
  }
);

export default RHFFinancialIndicatorsDataTable;
