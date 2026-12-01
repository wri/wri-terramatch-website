import { maxBy } from "lodash";
import { useCallback, useMemo } from "react";

import { deleteMedia, fileUploadOptions, prepareFileForUpload, useUploadFile } from "@/connections/Media";
import { useOrganisationMediaByCollection } from "@/connections/Organisation";
import { LOGO_SIZE } from "@/redesignComponents/content/Images/OrganisationLogo/OrganisationLogo";
import Log from "@/utils/log";

const LOGO_COLLECTION = "logo";

const getImagePosition = (value: unknown): { x: number; y: number } | null => {
  if (typeof value !== "object" || value == null || !("x" in value) || !("y" in value)) return null;

  const { x, y } = value;
  return typeof x === "number" && typeof y === "number" ? { x, y } : null;
};

const toLogoPosition = (position?: { x: number; y: number }) => {
  if (position == null) return undefined;

  const factor = LOGO_SIZE / 300;
  return { x: position.x * factor, y: position.y * factor };
};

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
      position: getImagePosition(latest.profileImagePosition) ?? undefined
    };
  }, [media]);

  const uploadLogo = useCallback(
    async (file: File, scale: number, position: { x: number; y: number }) => {
      uploadFile(
        await prepareFileForUpload(file, true, false, scale, position),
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

  const logoPosition = useMemo(() => toLogoPosition(logo?.position), [logo?.position]);

  return { logo, logoPosition, uploadLogo, removeLogo };
};
