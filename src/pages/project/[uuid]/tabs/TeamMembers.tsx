import { Box, TableCell as ChakraTableCell, TableRow, Text } from "@chakra-ui/react";
import { useMediaQuery } from "@mui/material";
import { useT } from "@transifex/react";
import { FC, useCallback, useMemo, useRef, useState } from "react";

import { bulkDeleteUserAssociations, useUserAssociations } from "@/connections/UserAssociation";
import { ProjectFullDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { useSearchTracking } from "@/hooks/useSearchTracking";
import { toUrlValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { getThemedColor } from "@/lib/theme";
import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";
import ActionCell from "@/redesignComponents/dataDisplay/Table/components/ActionCell";
import CustomTableCell from "@/redesignComponents/dataDisplay/Table/components/TableCell";
import Table, { type TableRenderRowContext } from "@/redesignComponents/dataDisplay/Table/Table";
import { RowData } from "@/redesignComponents/dataDisplay/Table/tableUtils";
import { DeleteIcon, UserAddIcon } from "@/redesignComponents/foundations/Icons";
import type { ListItemProps } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import ToolbarTable from "@/redesignComponents/navigation/Toolbar/ToolbarTable/ToolbarTable";
import { showToast } from "@/redesignComponents/status/Toast/showToast";
import { isPendingErrorState } from "@/store/apiSlice";
import { PAGE_CONTEXT_TEAM_MEMBERS_INDEX } from "@/utils/analytics/pageContext";
import { createTeamMembersIndexAnalytics } from "@/utils/analytics/teamMembersIndexAnalytics";
import { getTeamMemberSuggestions } from "@/utils/teamMemberSuggestions";

import InviteMonitoringPartnerModal from "../components/InviteMonitoringPartnerModal";

interface TeamMembersTabProps {
  project: ProjectFullDto;
}

export const TEAM_MEMBER_ROLE_CHOICES = [
  {
    id: "admin-ppc",
    name: "PPC Admin"
  },
  {
    id: "admin-terrafund",
    name: "TerraFund Admin"
  },
  {
    id: "admin-hbf",
    name: "HBF Admin"
  },
  {
    id: "admin-epa-ghana-pilot",
    name: "EPA Ghana Pilot Admin"
  },
  {
    id: "project-developer",
    name: "Monitoring Partner"
  },
  {
    id: "project-manager",
    name: "Project Manager"
  }
];

const TEAM_MEMBER_ROLES = ["project-developer", "project-manager"];

const TEAM_MEMBER_URL_KEYS = ["search", "role"] as const;

const analytics = createTeamMembersIndexAnalytics(PAGE_CONTEXT_TEAM_MEMBERS_INDEX);

const TeamMembersTab: FC<TeamMembersTabProps> = ({ project }) => {
  const t = useT();
  const isMobile = useMediaQuery("(max-width: 1200px)");
  const [showInviteModal, setShowInviteModal] = useState(false);
  // searchQuery filters the table; it only changes when a suggestion is picked or the search is cleared. It and the
  // role filter are kept in the URL.
  const {
    filters: { search, role: roleFromUrl },
    setFilters
  } = useUrlFilters(TEAM_MEMBER_URL_KEYS);
  const searchQuery = search[0] ?? "";
  const selectedRole = roleFromUrl.find(value => TEAM_MEMBER_ROLES.includes(value)) ?? null;
  // suggestionQuery is what is typed, and drives the suggestions.
  const [suggestionQuery, setSuggestionQuery] = useState("");
  const [deletePartnerData, setDeletePartnerData] = useState<RowData | null>(null);

  const [associatedUsersLoaded, { data: associatedUsers }] = useUserAssociations({
    uuid: project.uuid,
    model: "projects"
  });

  const ignoreClearAfterPickRef = useRef(false);

  const handleInvite = () => setShowInviteModal(true);

  const changeRole = useCallback(
    (role: string | null, clearedAll = false) => {
      analytics.trackFilterChanged({ filterField: "role", previous: selectedRole, next: role, clearedAll });
      setFilters({ role: role == null ? [] : [role] });
    },
    [selectedRole, setFilters]
  );

  const handleCloseDeleteModal = useCallback(() => {
    setDeletePartnerData(null);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (deletePartnerData == null) return;
    const uuid = deletePartnerData.uuid ?? "";
    setDeletePartnerData(null);
    try {
      await bulkDeleteUserAssociations(project.uuid, [uuid]);
    } catch (error) {
      const message = isPendingErrorState(error) ? error.message : undefined;
      showToast({
        label: (Array.isArray(message) ? message[0] : message) ?? t("Failed to remove team member"),
        type: "error",
        placement: "bottom",
        duration: 5000
      });
    }
  }, [deletePartnerData, project.uuid, t]);

  const teamMembers = useMemo(() => {
    const all =
      associatedUsers?.flatMap(member => {
        const roleName = member.roles.find(role => TEAM_MEMBER_ROLES.includes(role));
        if (roleName == null || (selectedRole != null && roleName !== selectedRole)) return [];

        return [
          {
            ...member,
            id: member.uuid,
            roleName,
            //TODO: replace with actual image once it is implemented
            // Every listed user is already a project member; pending invites live in v2_project_invites.
            status: "Accepted"
          }
        ];
      }) ?? [];

    const q = searchQuery.trim().toLowerCase();
    if (q.length === 0) return all;
    return all?.filter(member => {
      const includes = (key: keyof typeof member) =>
        typeof member?.[key] === "string" && (member?.[key] as string).toLowerCase().includes(q);

      return (
        includes("fullName") ||
        includes("organisationName") ||
        includes("emailAddress") ||
        includes("roleName") ||
        includes("status")
      );
    });
  }, [associatedUsers, selectedRole, searchQuery]);

  const { trackSearchQueryChanged } = useSearchTracking(analytics.trackSearchUsed, {
    resultCount: teamMembers.length,
    loading: !associatedUsersLoaded
  });

  const applySearchQuery = useCallback(
    (query: string) => {
      setFilters({ search: toUrlValue(query) });
      trackSearchQueryChanged(query);
    },
    [setFilters, trackSearchQueryChanged]
  );

  const handleQueryChange = useCallback(
    (query: string) => {
      // The search clears its input right after a pick, which reports an empty query: that is only an echo of the pick.
      if (query === "" && ignoreClearAfterPickRef.current) {
        ignoreClearAfterPickRef.current = false;
        return;
      }
      ignoreClearAfterPickRef.current = false;
      setSuggestionQuery(query);
      if (query.trim() === "") applySearchQuery(query);
    },
    [applySearchQuery]
  );

  const handleSuggestionSelect = useCallback(
    (option: ListItemProps) => {
      ignoreClearAfterPickRef.current = true;
      applySearchQuery(option.label);
    },
    [applySearchQuery]
  );

  const suggestionOptions = useMemo<ListItemProps[]>(
    () => getTeamMemberSuggestions(associatedUsers, suggestionQuery),
    [associatedUsers, suggestionQuery]
  );

  return (
    <Box paddingTop={2} paddingBottom={6} minHeight="525px" width="100%">
      <ToolbarTable
        className="sticky top-[5.5625rem] z-10 mb-3 !px-8 !py-4 mobile:top-[7.8125rem]"
        onClearFilters={() => {
          changeRole(null, true);
          applySearchQuery("");
          setSuggestionQuery("");
        }}
        filters={[
          {
            mainActionLabel: t(
              selectedRole !== null
                ? selectedRole === "project-developer"
                  ? "Monitoring Partner"
                  : "Project Manager"
                : "Role"
            ),
            variant: "secondary",
            mainActionOnClick: () =>
              changeRole(selectedRole === "project-developer" ? "project-manager" : "project-developer"),
            otherActions: [
              {
                label: t("Monitoring Partner"),
                value: "project-developer",
                onClick: () => changeRole("project-developer")
              },
              {
                label: t("Project Manager"),
                value: "project-manager",
                onClick: () => changeRole("project-manager")
              }
            ]
          }
        ]}
        search={{
          label: teamMembers.length === 1 ? t("Member") : t("Members"),
          placeholder: t("Search"),
          defaultValue: searchQuery,
          options: suggestionOptions,
          displayResults: "text",
          onSelect: handleSuggestionSelect,
          onQueryChange: handleQueryChange,
          count: teamMembers?.length ?? 0
        }}
        button={{
          children: t("Add Team Member"),
          leftIcon: <UserAddIcon />,
          onClick: handleInvite
        }}
        tooltipContent={t(
          "Team members who join your project as monitoring partners will have full access to your project data and reports."
        )}
        showClearFilters={selectedRole !== null}
      />
      <Box className="px-8 mobile:!w-full mobile:overflow-auto">
        <Table
          data={teamMembers ?? []}
          onSortChange={analytics.trackSortApplied}
          renderRow={useCallback(
            (rowData: RowData, context?: TableRenderRowContext) => (
              <TableRow className={context?.className != null ? `group ${context.className}` : "group"}>
                <ChakraTableCell {...context?.getCellProps("fullName")}>
                  <CustomTableCell
                    avatars={[
                      {
                        name: rowData.fullName,
                        src: (rowData as any).image,
                        ariaLabel: rowData.fullName
                      }
                    ]}
                  />
                </ChakraTableCell>
                <ChakraTableCell {...context?.getCellProps("organisationName")}>
                  {t(rowData?.organisationName)}
                </ChakraTableCell>
                {!isMobile && (
                  <ChakraTableCell {...context?.getCellProps("emailAddress")}>{rowData?.emailAddress}</ChakraTableCell>
                )}
                <ChakraTableCell {...context?.getCellProps("roleName")}>
                  {rowData?.roleName != null
                    ? t(TEAM_MEMBER_ROLE_CHOICES.find(choice => choice.id === rowData.roleName)?.name)
                    : "-"}
                </ChakraTableCell>
                <ChakraTableCell {...context?.getCellProps("status")}>{t(rowData?.status)}</ChakraTableCell>
                <ChakraTableCell {...context?.getCellProps("actions")}>
                  <ActionCell
                    // TODO: comment out for now as we don't have an edit functionality yet
                    // button={{
                    //   children: t("Edit"),
                    //   onClick: () => Log.debug("Edit team member click"),
                    //   leftIcon: (
                    //     <Edit
                    //       // className="!text-theme-neutral-900 hidden"
                    //       className="hidden"
                    //       css={{
                    //         "& svg path": {
                    //           fill: getThemedColor("neutral", 900) + " !important",
                    //           color: getThemedColor("neutral", 900) + " !important"
                    //         }
                    //       }}
                    //     />
                    //   )
                    // }}
                    buttonSecondary={
                      rowData?.isManager
                        ? undefined
                        : {
                            children: t("Remove"),
                            variant: "secondary",
                            onClick: () => {
                              // Every listed user is an accepted project member.
                              analytics.trackRowActionClicked({
                                actionType: "remove",
                                entityId: rowData.uuid ?? null,
                                status: "approved"
                              });
                              setDeletePartnerData(rowData);
                            },
                            leftIcon: (
                              <DeleteIcon
                                className="!text-theme-error-500"
                                css={{
                                  "& svg path": {
                                    fill: getThemedColor("error", 500) + " !important",
                                    color: getThemedColor("error", 500) + " !important"
                                  }
                                }}
                              />
                            ),
                            className: "!text-theme-error-900 !border-theme-error-300 !bg-theme-error-100 aaaaa",
                            size: "small"
                          }
                    }
                  />
                </ChakraTableCell>
              </TableRow>
            ),
            [t, isMobile]
          )}
          columns={[
            {
              key: "fullName",
              label: t("Name"),
              sortable: true,
              fluid: true
            },
            {
              key: "organisationName",
              label: t("Organization"),
              sortable: true,
              fluid: true
            },
            ...(isMobile
              ? []
              : [
                  {
                    key: "emailAddress",
                    label: t("Email"),
                    sortable: true,
                    fluid: true
                  }
                ]),
            {
              key: "roleName",
              label: t("Role"),
              sortable: true
            },
            {
              key: "status",
              label: t("Status"),
              sortable: true
            },
            {
              key: "actions",
              label: t(""),
              sortable: false
            }
          ]}
        />
      </Box>

      <InviteMonitoringPartnerModal
        projectUUID={project?.uuid}
        open={showInviteModal}
        onClose={() => setShowInviteModal(false)}
      />
      <ModalConfirmation
        open={deletePartnerData != null}
        onOpenChange={handleCloseDeleteModal}
        size="medium"
        blocking
        title={t("Remove Team Member")}
        contentLayout="custom"
        content={
          <Text
            textStyle="400"
            color="neutral.900"
            dangerouslySetInnerHTML={{
              __html: t(
                "Are you sure you want to remove <b>{full_name}</b> as a Monitoring Partner to {project_name}?",
                {
                  project_name: project?.name ?? "",
                  full_name: deletePartnerData?.fullName ?? ""
                }
              )
            }}
          />
        }
        confirmButton={{
          id: "confirm",
          children: t("Confirm"),
          onClick: handleConfirmDelete
        }}
        cancelButton={{ variant: "borderless" }}
      />
    </Box>
  );
};

export default TeamMembersTab;
