import { useCallback, useMemo } from "react";

import { deleteMedia, fileUploadOptions, prepareFileForUpload, useUploadFile } from "@/connections/Media";
import { reloadMyUser } from "@/connections/User";
import { UserDto } from "@/generated/v3/userService/userServiceSchemas";
import {
  ImagePosition,
  toEditableImage,
  toStoredImagePosition
} from "@/redesignComponents/content/Images/ProfileImage/profileImagePosition";
import Log from "@/utils/log";

const PROFILE_IMAGE_COLLECTION = "profile_image";

/**
 * The current user's profile image, with the means to change it. The image is embedded in the users/me
 * response, so that is reloaded after every change.
 */
export const useProfileImage = ({ uuid, profileImage }: UserDto) => {
  const uploadFile = useUploadFile({
    pathParams: { entity: "users", collection: PROFILE_IMAGE_COLLECTION, uuid }
  });

  // The generated type doesn't reflect it, but profileImage is null for users without one.
  const image = useMemo(() => (profileImage == null ? undefined : toEditableImage(profileImage)), [profileImage]);

  const uploadProfileImage = useCallback(
    async (file: File, scale: number, position: ImagePosition) => {
      uploadFile(
        await prepareFileForUpload(file, true, false, scale, toStoredImagePosition(position)),
        // Upload errors are logged by `fileUploadOptions`.
        fileUploadOptions(file, PROFILE_IMAGE_COLLECTION, { onSuccess: reloadMyUser })
      );
    },
    [uploadFile]
  );

  const removeProfileImage = useCallback(async () => {
    if (image == null) return;

    try {
      await deleteMedia(image.uuid);
      reloadMyUser();
    } catch (error) {
      Log.error("Failed to remove profile image", error);
    }
  }, [image]);

  return { profileImage: image, uploadProfileImage, removeProfileImage };
};
