import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import type { ParsedUrlQuery } from "querystring";
import { useRef, useState } from "react";

import EntityInformationRequiredModal from "@/components/extensive/EntityInformationRequiredModal";
import { type StatusBarStatus, getStatusProps } from "@/components/extensive/EntityStatusBar";
import EntityStatusModal from "@/components/extensive/EntityStatusModal";
import { STEP_QUERY_PARAM } from "@/components/extensive/WizardForm/useFormNavigation";
import { FormEntity } from "@/connections/Form";
import { useMyOrg } from "@/connections/Organisation";
import { INFORMATION_REQUIRED, PENDING_APPROVAL } from "@/constants/statuses";
import { getEntityEditPageLink, getEntityEditPathSegment, v3EntityName } from "@/helpers/entity";
import { useGetReadableEntityName } from "@/hooks/entity/useGetReadableEntityName";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { withReportOrigin } from "@/pages/reports/reportIndex.utils";
import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";
import { WarningIcon } from "@/redesignComponents/foundations/Icons/Function/WarningIcon";
import { useRouter } from "@/router/useRouter";
import { EntityName, SingularEntityName } from "@/types/common";
import { appendQueryParams } from "@/utils/appendQueryParams";
import { isReportOwnedByOtherOrg, ReportOwner } from "@/utils/reportOwnership";

interface GetEditEntityHandlerArgs {
  entityUUID: string;
  entityName: EntityName | SingularEntityName | string;
  entityStatus: string;
  updateRequestStatus: string | null;
  entityTitle?: string;
  reportTitle?: string;
  feedback?: string | null;
  useStatusModal?: boolean;
  useInformationRequiredModal?: boolean;
  /** Report origin (from / profile / origin) to carry into the edit form; defaults to the current page query. */
  originQuery?: ParsedUrlQuery;
  /** Organisation that owns the report; members of other organisations get a View Only modal instead of editing. */
  reportOwner?: ReportOwner | null;
}

/**
 * To get edit entity handler, this will apply the shared logic to all entities.
 * Returns `handleEdit` to trigger the appropriate modal and `EditModals` to render in the component tree.
 */
export const useGetEditEntityHandler = ({
  entityName,
  entityUUID,
  entityStatus,
  updateRequestStatus,
  feedback,
  useStatusModal = false,
  entityTitle,
  reportTitle,
  useInformationRequiredModal = false,
  originQuery,
  reportOwner
}: GetEditEntityHandlerArgs) => {
  const t = useT();
  const router = useRouter();
  const [stepId, setStepId] = useState<string | null | undefined>(undefined);
  const [openStatusModal, setOpenStatusModal] = useState(false);
  const [openReviewInProgressModal, setOpenReviewInProgressModal] = useState(false);
  const [openViewOnlyModal, setOpenViewOnlyModal] = useState(false);
  const [, myOrg] = useMyOrg();
  const isAdmin = useIsAdmin();
  const isOwnedByOtherOrg = isReportOwnedByOtherOrg(reportOwner, myOrg?.organisationId, isAdmin);
  const [openConfirmEditModal, setOpenConfirmEditModal] = useState(false);
  const pendingStepId = useRef<string | null | undefined>(undefined);
  const { getReadableEntityName } = useGetReadableEntityName();
  const editEntityName = getEntityEditPathSegment(entityName as EntityName | SingularEntityName);
  const formEntityName = v3EntityName(entityName as EntityName | SingularEntityName) as FormEntity;
  const hasRelevantUpdateRequest =
    updateRequestStatus === PENDING_APPROVAL || updateRequestStatus === INFORMATION_REQUIRED;
  const effectiveStatus = (hasRelevantUpdateRequest ? updateRequestStatus : entityStatus) as StatusBarStatus;
  const awaitingApproval = entityStatus === PENDING_APPROVAL || updateRequestStatus === PENDING_APPROVAL;
  const needsMoreInformation = entityStatus === INFORMATION_REQUIRED || updateRequestStatus === INFORMATION_REQUIRED;
  const shouldShowInformationRequiredModal = useInformationRequiredModal && needsMoreInformation && !awaitingApproval;
  const shouldShowStatusFeedbackModal = useStatusModal && needsMoreInformation && !awaitingApproval;
  const statusProps = getStatusProps(
    t,
    { status: entityStatus, updateRequestStatus } as Parameters<typeof getStatusProps>[1],
    effectiveStatus
  );

  let editTitle = t("Edit {entityName}?", {
    entityName: getReadableEntityName(entityName as EntityName | SingularEntityName, true)
  });

  let editContent: string = t(
    "Are you sure you want to edit {entityTitle} {reportTitle} Editing this {entityName} will require it to be resubmitted for approval.",
    {
      entityTitle: (
        <Text as="span" textStyle="400-bold">
          {entityTitle ?? ""}
        </Text>
      ),
      reportTitle: (
        <>
          <Text as="span" textStyle="400-bold">
            {reportTitle ?? getReadableEntityName(entityName as EntityName | SingularEntityName, true)}
          </Text>
          ?<br />
          <br />
        </>
      ),
      entityName: getReadableEntityName(entityName as EntityName | SingularEntityName, true)
    }
  );

  const goToEditForm = (targetStepId?: string | null) => {
    const editHref = `/entity/${editEntityName}/edit/${entityUUID}`;
    const editParams = targetStepId != null ? { [STEP_QUERY_PARAM]: targetStepId } : { mode: "edit" };
    // Keep the report's origin (from / profile / origin) so the edit form and its breadcrumbs can return to it.
    router.push(withReportOrigin(appendQueryParams(editHref, editParams), originQuery ?? router.query));
  };

  const handleEdit = (stepId?: string | null) => {
    if (isOwnedByOtherOrg) {
      setOpenViewOnlyModal(true);
    } else if (entityStatus === "due") {
      goToEditForm(stepId);
      return;
    } else if (awaitingApproval) {
      setOpenReviewInProgressModal(true);
    } else if (shouldShowInformationRequiredModal || (shouldShowStatusFeedbackModal && statusProps != null)) {
      setStepId(stepId);
      setOpenStatusModal(true);
    } else {
      pendingStepId.current = stepId;
      if (entityStatus === "draft") {
        goToEditForm(stepId);
        return;
      }
      setOpenConfirmEditModal(true);
    }
  };

  const EditModals = (
    <>
      <ModalConfirmation
        open={openViewOnlyModal}
        onOpenChange={open => setOpenViewOnlyModal(open)}
        title={t("View Only")}
        content={
          <Flex flexDirection="column" gap={2} alignItems="center">
            <Text textStyle="400" color="neutral.900">
              {t(
                "This {entityName} belongs to {organizationName} and can only be edited or submitted by members of that organization. You can still view and download it. If you have questions or need changes made, please contact {email}.",
                {
                  entityName: getReadableEntityName(entityName as EntityName | SingularEntityName, true),
                  organizationName: reportOwner?.name ?? "",
                  email: (
                    <a href="mailto:info@terramatch.org" className="text-primary-500 underline">
                      info@terramatch.org
                    </a>
                  )
                }
              )}
            </Text>
          </Flex>
        }
        buttonsCancel={[
          {
            id: "cancel",
            className: "w-fit",
            variant: "secondary",
            children: t("Close"),
            onClick: () => setOpenViewOnlyModal(false)
          }
        ]}
      />
      <ModalConfirmation
        open={openReviewInProgressModal}
        onOpenChange={open => setOpenReviewInProgressModal(open)}
        title={t("Review in Progress")}
        contentLayout="custom"
        content={
          <Flex gap={2} alignItems="flex-start" pt={2}>
            <WarningIcon boxSize={4} color="warning.500" mt={0.5} flexShrink={0} />
            <Text textStyle="400" color="neutral.900">
              {t(
                "While we review your {entityName}, it is closed for editing. A Reviewer will either approve this {entityName} or request more information. If you have any questions or have critical changes to make in the meantime, please contact {email} with the details.",
                {
                  entityName: getReadableEntityName(entityName as EntityName | SingularEntityName, true),
                  email: (
                    <a href="mailto:info@terramatch.org" className="text-primary-500 underline">
                      info@terramatch.org
                    </a>
                  )
                }
              )}
            </Text>
          </Flex>
        }
        buttonsCancel={[
          {
            id: "cancel",
            className: "w-fit",
            variant: "secondary",
            children: t("Close"),
            onClick: () => setOpenReviewInProgressModal(false)
          }
        ]}
      />
      {useInformationRequiredModal ? (
        <EntityInformationRequiredModal
          feedback={feedback}
          entityName={formEntityName}
          entityUuid={entityUUID}
          formStepId={stepId}
          open={openStatusModal}
          onOpenChange={setOpenStatusModal}
        />
      ) : (
        statusProps != null && (
          <EntityStatusModal
            statusProps={statusProps}
            feedback={feedback}
            showProvideFeedback={shouldShowStatusFeedbackModal}
            entityName={formEntityName}
            entityUuid={entityUUID}
            formStepId={stepId}
            open={openStatusModal}
            onOpenChange={setOpenStatusModal}
          />
        )
      )}
      <ModalConfirmation
        open={openConfirmEditModal}
        onOpenChange={open => setOpenConfirmEditModal(open)}
        title={editTitle}
        content={editContent}
        classNameGroup="!w-full"
        buttonsCancel={[
          {
            id: "cancel",
            className: "!w-full",
            variant: "secondary",
            children: useInformationRequiredModal ? t("Close") : t("Cancel"),
            onClick: () => setOpenConfirmEditModal(false)
          }
        ]}
        buttonsPrimary={[
          {
            id: "edit",
            className: "!w-full",
            variant: "primary",
            children: t("Edit"),
            onClick: () => {
              setOpenConfirmEditModal(false);
              const stepId = pendingStepId.current;
              const editHref =
                stepId != null
                  ? appendQueryParams(`/entity/${editEntityName}/edit/${entityUUID}`, { [STEP_QUERY_PARAM]: stepId })
                  : entityStatus === "approved"
                  ? getEntityEditPageLink(entityName, entityUUID)
                  : appendQueryParams(`/entity/${editEntityName}/edit/${entityUUID}`, { mode: "edit" });
              router.push(withReportOrigin(editHref, originQuery ?? router.query));
            }
          }
        ]}
      />
    </>
  );

  return { handleEdit, EditModals };
};
