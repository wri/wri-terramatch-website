import { useT } from "@transifex/react";
import { type DesignSystemLabels, DesignSystemLocaleProvider } from "@worldresources/wri-design-systems";
import { FC, PropsWithChildren, useMemo } from "react";

/** Translates the Design System's internal UI strings through Transifex. */
const DesignSystemLocale: FC<PropsWithChildren> = ({ children }) => {
  const t = useT();

  const labels = useMemo<DesignSystemLabels>(
    () => ({
      CloseButton: { closeLabel: t("Close") },
      Combobox: {
        requiredSymbolLabel: t("required"),
        optionalSuffix: t("(optional)"),
        defaultInputAriaLabel: t("Combobox input"),
        clearSelectionLabel: t("Clear selection"),
        toggleOptionsLabel: t("Toggle options"),
        noItemsFoundLabel: t("No items found"),
        createOptionLabel: (value: string) => t("Create “{value}”", { value }),
        loadingLabel: t("Loading")
      },
      InlineMessage: { roleDescription: t("Note") },
      Search: { filterPlaceholder: t("Filter"), filterAriaLabel: t("Search filter") },
      Select: {
        defaultAriaLabel: t("Select input"),
        requiredSuffix: ` ${t("required.")}`,
        disabledSuffix: ` ${t("Disabled.")}`
      },
      Tag: { closeButtonAriaLabel: (label: string) => t("{label} tag close button", { label }) },
      TextInput: { requiredSymbolLabel: t("required"), optionalSuffix: t("(optional)") },
      Toast: { dismissLabel: t("Dismiss") }
    }),
    [t]
  );

  return <DesignSystemLocaleProvider labels={labels}>{children}</DesignSystemLocaleProvider>;
};

export default DesignSystemLocale;
