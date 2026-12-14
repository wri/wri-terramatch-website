import { useT } from "@transifex/react";
import { useCallback } from "react";

import { organisationExport } from "@/generated/v3/userService/userServiceComponents";
import { useDownloadToastMessages } from "@/hooks/translation/useDownloadToastMessages";
import { runWithDownloadToast } from "@/utils/downloadToast";
import Log from "@/utils/log";

/**
 * Downloads the organisation profile CSV (`[organization]-profile.csv`). The page header and the organisation form
 * both use it so the two downloads are the same file.
 */
export const useDownloadOrganisationProfile = (organisationUuid?: string) => {
  const t = useT();
  const downloadToastMessages = useDownloadToastMessages();

  return useCallback(async () => {
    if (organisationUuid == null) return;

    try {
      await runWithDownloadToast(
        {
          downloading: t("Downloading Organization Profile"),
          complete: downloadToastMessages.complete,
          error: downloadToastMessages.error
        },
        () => organisationExport.downloadFile({ pathParams: { uuid: organisationUuid } }),
        "exportToast"
      );
    } catch (error) {
      Log.error("Error exporting organisation profile", error);
    }
  }, [downloadToastMessages, organisationUuid, t]);
};
