import { useT } from "@transifex/react";
import { ChangeEvent, FC, useCallback, useMemo, useRef, useState } from "react";

import { useGadmOptions } from "@/connections/Gadm";
import { reloadMyUser } from "@/connections/User";
import { Roles } from "@/generated/v3/userService/userServiceConstants";
import { UserDto } from "@/generated/v3/userService/userServiceSchemas";
import ModalUploadImage from "@/redesignComponents/containers/Modal/ModalUploadImage";
import AccountBanner from "@/redesignComponents/content/Banner/AccountBanner/AccountBanner";
import { AccountIcon } from "@/redesignComponents/foundations/Icons/NavigationSections/AccountIcon";
import { FileType } from "@/types/common";
import { formatOptionsList } from "@/utils/options";

import { useProfileImage } from "./useProfileImage";

type RoleName = keyof typeof Roles.ROLE_NAMES;

const isRoleName = (role: string): role is RoleName => role in Roles.ROLE_NAMES;

const getInitials = ({ firstName, lastName, emailAddress }: UserDto) => {
  const initials = [firstName, lastName].map(name => name?.trim().charAt(0) ?? "").join("");
  return (initials.length > 0 ? initials : emailAddress.charAt(0)).toUpperCase();
};

export interface MyAccountBannerProps {
  user: UserDto;
}

const MyAccountBanner: FC<MyAccountBannerProps> = ({ user }) => {
  const t = useT();
  const countryOptions = useGadmOptions({ level: 0 });
  const { profileImage, uploadProfileImage, removeProfileImage } = useProfileImage(user);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [pendingImageFile, setPendingImageFile] = useState<File>();

  // Without an image, "Edit" goes straight to the file picker; with one, it opens the crop modal on it.
  const editProfileImage = useCallback(() => {
    if (profileImage == null) {
      fileInputRef.current?.click();
    } else {
      setIsImageModalOpen(true);
    }
  }, [profileImage]);

  const selectImageFile = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file == null) return;

    setPendingImageFile(file);
    setIsImageModalOpen(true);
  }, []);

  const closeImageModal = useCallback(() => {
    setIsImageModalOpen(false);
    setPendingImageFile(undefined);
  }, []);

  const header = useMemo(() => {
    const roleName = user.roles.find(isRoleName);
    return {
      name: user.fullName ?? user.emailAddress,
      initials: getInitials(user),
      emailAddress: user.emailAddress,
      roleName: roleName == null ? undefined : t(Roles.ROLE_NAMES[roleName]),
      organisationName: user.organisationName ?? undefined,
      country: user.country == null ? undefined : formatOptionsList(countryOptions ?? [], [user.country]),
      countryCode: user.country ?? undefined,
      profileImage:
        profileImage?.src == null
          ? undefined
          : { src: profileImage.src, scale: profileImage.scale, position: profileImage.position },
      onProfileImageClick: editProfileImage
    };
  }, [countryOptions, editProfileImage, profileImage, t, user]);

  return (
    <>
      <AccountBanner
        header={header}
        breadcrumbs={[{ icon: <AccountIcon />, label: t("My Account"), link: "/account" }]}
        suffix={null}
      />
      <input ref={fileInputRef} type="file" accept={FileType.Image} hidden onChange={selectImageFile} />
      <ModalUploadImage
        open={isImageModalOpen}
        onClose={closeImageModal}
        title={t("Profile Image")}
        imgSrc={profileImage?.src}
        mediaUuid={profileImage?.uuid}
        scale={profileImage?.scale}
        positionActive={profileImage?.position}
        initialFile={pendingImageFile}
        onUploadFile={uploadProfileImage}
        onRemoveFile={removeProfileImage}
        // A re-cropped image is saved by the modal itself; the copy embedded in users/me needs reloading.
        onUpdateExistingScale={reloadMyUser}
        isProjectCover={false}
      />
    </>
  );
};

export default MyAccountBanner;
