import { maxBy } from "lodash";
import { useCallback, useMemo } from "react";

import { deleteMedia, fileUploadOptions, prepareFileForUpload, useUploadFile } from "@/connections/Media";
import { useOrganisationMediaByCollection } from "@/connections/Organisation";
import {
  ImagePosition,
  parseImagePosition,
  toStoredImagePosition
} from "@/redesignComponents/content/Images/ProfileImage/profileImagePosition";
import Log from "@/utils/log";

const LOGO_COLLECTION = "logo";

export const useOrganisationLogo = (organisationUuid?: string) => {
  const [, { media }] = useOrganisationMediaByCollection({
    organisationUuid: organisationUuid ?? "",
    collectionName: LOGO_COLLECTION
  });
  const uploadFile = useUploadFile({
    pathParams: { entity: "organisations", collection: LOGO_COLLECTION, uuid: organisationUuid ?? "" }
  });

  const logo = useMemo(() => {
    const latest = maxBy(media, "createdAt");
    if (latest == null) return undefined;

    const scale = Number(latest.profileImageScale);
    return {
      uuid: latest.uuid,
      src: latest.url ?? undefined,
      scale: latest.profileImageScale == null || Number.isNaN(scale) ? undefined : scale,
      position: parseImagePosition(latest.profileImagePosition) ?? undefined
    };
  }, [media]);

  const uploadLogo = useCallback(
    async (file: File, scale: number, position: ImagePosition) => {
      uploadFile(
        await prepareFileForUpload(file, true, false, scale, toStoredImagePosition(position)),
        // Upload errors are logged by `fileUploadOptions`.
        fileUploadOptions(file, LOGO_COLLECTION)
      );
    },
    [uploadFile]
  );

  const removeLogo = useCallback(async () => {
    if (logo == null) return;

    try {
      await deleteMedia(logo.uuid);
    } catch (error) {
      Log.error("Failed to remove organisation logo", error);
    }
  }, [logo]);

  return { logo, uploadLogo, removeLogo };
};
