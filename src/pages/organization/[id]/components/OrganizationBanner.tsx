import { useT } from "@transifex/react";
import { useRouter } from "next/router";
import { ChangeEvent, FC, useCallback, useMemo, useRef, useState } from "react";

import { useGadmOptions } from "@/connections/Gadm";
import { useOrganisationUserAssociations } from "@/connections/UserAssociation";
import { getOrganisationTypeOptions } from "@/constants/options/organisations";
import { organisationExport } from "@/generated/v3/userService/userServiceComponents";
import { OrganisationFullDto } from "@/generated/v3/userService/userServiceSchemas";
import { useDownloadToastMessages } from "@/hooks/translation/useDownloadToastMessages";
import ModalUploadImage from "@/redesignComponents/containers/Modal/ModalUploadImage";
import OrganisationBanner, {
  OrganisationBannerProps
} from "@/redesignComponents/content/Banner/OrganisationBanner/OrganisationBanner";
import { FileType } from "@/types/common";
import { runWithDownloadToast } from "@/utils/downloadToast";
import Log from "@/utils/log";
import { formatOptionsList } from "@/utils/options";

import InviteTeamMemberModal from "./InviteTeamMemberModal";
import { getOrganisationEditUrl } from "./organisationUrls";
import { useOrganisationLogo } from "./useOrganisationLogo";

const MAX_TEAM_AVATARS = 5;

export interface OrganizationBannerProps extends Omit<OrganisationBannerProps, "header"> {
  organization?: OrganisationFullDto;
  gotoTeamMembers: () => void;
}

const OrganizationBanner: FC<OrganizationBannerProps> = ({ organization, gotoTeamMembers, ...bannerProps }) => {
  const t = useT();
  const router = useRouter();
  const countryOptions = useGadmOptions({ level: 0 });
  const downloadToastMessages = useDownloadToastMessages();
  const [showInviteModal, setShowInviteModal] = useState(false);

  const editOrganisation = useCallback(() => {
    if (organization != null) router.push(getOrganisationEditUrl(organization.uuid));
  }, [organization, router]);

  const downloadProfile = useCallback(async () => {
    if (organization == null) return;

    try {
      await runWithDownloadToast(
        {
          downloading: t("Downloading Organization Profile"),
          complete: downloadToastMessages.complete,
          error: downloadToastMessages.error
        },
        () => organisationExport.downloadFile({ pathParams: { uuid: organization.uuid } }),
        "exportToast"
      );
    } catch (error) {
      Log.error("Error exporting organisation profile", error);
    }
  }, [downloadToastMessages, organization, t]);

  const openInviteModal = useCallback(() => setShowInviteModal(true), []);
  const closeInviteModal = useCallback(() => setShowInviteModal(false), []);

  const { logo, uploadLogo, removeLogo } = useOrganisationLogo(organization?.uuid);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
  const [pendingLogoFile, setPendingLogoFile] = useState<File>();

  // Without a logo, "Add logo" goes straight to the file picker; with one, "Edit" opens the crop modal on it.
  const editLogo = useCallback(() => {
    if (logo == null) {
      logoInputRef.current?.click();
    } else {
      setIsLogoModalOpen(true);
    }
  }, [logo]);

  const selectLogoFile = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file == null) return;

    setPendingLogoFile(file);
    setIsLogoModalOpen(true);
  }, []);

  const closeLogoModal = useCallback(() => {
    setIsLogoModalOpen(false);
    setPendingLogoFile(undefined);
  }, []);
  const [, { data: approvedUsers }] = useOrganisationUserAssociations({
    organisationUuid: organization?.uuid ?? "",
    status: "approved"
  });

  const team = useMemo(
    () =>
      (approvedUsers ?? []).slice(0, MAX_TEAM_AVATARS).map(({ fullName }) => ({
        name: fullName,
        avatar: { name: fullName }
      })),
    [approvedUsers]
  );

  const hqCountry = organization?.hqCountry;
  const organisationType = organization?.type;
  const foundingDate = organization?.foundingDate;

  return (
    <>
      <OrganisationBanner
        {...bannerProps}
        header={{
          name: organization?.name ?? t("Organization"),
          logoSrc: logo?.src,
          logoScale: logo?.scale,
          logoPosition: logo?.position,
          organisationType:
            organisationType == null ? undefined : formatOptionsList(getOrganisationTypeOptions(t), organisationType),
          country: hqCountry == null ? undefined : formatOptionsList(countryOptions ?? [], [hqCountry]),
          countryCode: hqCountry ?? undefined,
          foundedYear: foundingDate == null ? undefined : new Date(foundingDate).getFullYear().toString(),
          websiteUrl: organization?.webUrl ?? undefined,
          team,
          isDownloadDisabled: organization == null,
          onLogoClick: editLogo,
          onEditClick: editOrganisation,
          onDownloadClick: downloadProfile,
          onAddTeamClick: openInviteModal,
          gotoTeamMembers
        }}
      />
      <input ref={logoInputRef} type="file" accept={FileType.Image} hidden onChange={selectLogoFile} />
      <ModalUploadImage
        open={isLogoModalOpen}
        onClose={closeLogoModal}
        title={t("Organization Logo")}
        imgSrc={logo?.src}
        mediaUuid={logo?.uuid}
        scale={logo?.scale}
        positionActive={logo?.position}
        initialFile={pendingLogoFile}
        onUploadFile={uploadLogo}
        onRemoveFile={removeLogo}
        isProjectCover={false}
      />
      {organization != null && (
        <InviteTeamMemberModal organisationUUID={organization.uuid} open={showInviteModal} onClose={closeInviteModal} />
      )}
    </>
  );
};

export default OrganizationBanner;
