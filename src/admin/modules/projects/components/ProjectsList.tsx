import { Stack } from "@mui/material";
import { FC } from "react";
import {
  AutocompleteInput,
  Datagrid,
  EditButton,
  FunctionField,
  NumberField,
  ReferenceInput,
  SearchInput,
  SelectInput,
  ShowButton,
  TextField,
  WrapperField
} from "react-admin";

import ListActions, { AutoResetSort } from "@/admin/components/Actions/ListActions";
import { List } from "@/admin/components/AdminList";
import ExportProcessingAlert from "@/admin/components/Alerts/ExportProcessingAlert";
import CustomBulkDeleteWithConfirmButton from "@/admin/components/Buttons/CustomBulkDeleteWithConfirmButton";
import CustomDeleteWithConfirmButton from "@/admin/components/Buttons/CustomDeleteWithConfirmButton";
import FrameworkSelectionDialog, { useFrameworkExport } from "@/admin/components/Dialogs/FrameworkSelectionDialog";
import CustomChipField from "@/admin/components/Fields/CustomChipField";
import CountryFlag from "@/components/dashboard/CountryFlag";
import Menu from "@/components/elements/Menu/Menu";
import { MENU_PLACEMENT_BOTTOM_LEFT } from "@/components/elements/Menu/MenuVariant";
import Text from "@/components/elements/Text/Text";
import Icon, { IconNames } from "@/components/extensive/Icon/Icon";
import { useGadmChoices, useGadmOptions } from "@/connections/Gadm";
import { getProjectCohortOptions } from "@/constants/options/cohort";
import { getChangeRequestStatusOptions, getPlantingStatusOptions, getStatusOptions } from "@/constants/options/status";
import { useUserFrameworkChoices } from "@/constants/options/userFrameworksChoices";
import { ProjectLightDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { formatOptionsList, optionToChoices } from "@/utils/options";

import modules from "../..";

const tableMenu = [
  {
    id: "1",
    render: () => <ShowButton />
  },
  {
    id: "2",
    render: () => <EditButton />
  },
  {
    id: "3",
    render: () => (
      <WrapperField>
        <CustomDeleteWithConfirmButton source="name" />
      </WrapperField>
    )
  }
];

const ProjectDataGrid = () => {
  const frameworkInputChoices = useUserFrameworkChoices();
  const countryOptions = useGadmOptions({ level: 0 });
  return (
    <Datagrid bulkActionButtons={<CustomBulkDeleteWithConfirmButton source="name" />} rowClick={"show"}>
      <TextField source="name" label="Project Name" />
      <FunctionField
        source="status"
        label="Status"
        sortable={false}
        render={(record: ProjectLightDto) => {
          const { title } = getStatusOptions().find((option: any) => option.value === record.status) ?? {};
          return <CustomChipField label={title} />;
        }}
      />
      <FunctionField
        source="updateRequestStatus"
        label="Change Request Status"
        sortable={false}
        render={(record: ProjectLightDto) => {
          const { title } =
            getChangeRequestStatusOptions().find((option: any) => option.value === record.updateRequestStatus) ?? {};
          return title ? <CustomChipField label={title} /> : null;
        }}
      />
      <FunctionField
        source="plantingStatus"
        label="Planting Status"
        sortable={false}
        render={(record: ProjectLightDto) => {
          const { title } =
            getPlantingStatusOptions().find((option: any) => option.value === record.plantingStatus) ?? {};
          return title ? <CustomChipField label={title} /> : null;
        }}
      />
      <TextField source="organisationName" label="Organization" />
      <NumberField source="totalHectaresRestoredSum" label="Hectares Restored" sortable={false} emptyText="0" />
      <FunctionField
        source="frameworkKey"
        label="Framework"
        render={(record: ProjectLightDto) => {
          const frameworkKey = record.frameworkKey;
          return frameworkInputChoices.find(({ id }) => id === frameworkKey)?.name ?? frameworkKey;
        }}
        sortable={false}
      />
      <FunctionField
        source="level0Project"
        label="Country"
        render={(record: ProjectLightDto) => {
          const country = record.level0Project?.[0];
          return (
            country != null && (
              <div className="flex items-center gap-2">
                <CountryFlag src={`/flags/${country.toLowerCase()}.svg`} size="md" alt="" />
                <Text variant="text-14-light">{formatOptionsList(countryOptions ?? [], country)}</Text>
              </div>
            )
          );
        }}
        sortable={true}
      />
      <Menu menu={tableMenu} placement={MENU_PLACEMENT_BOTTOM_LEFT}>
        <Icon name={IconNames.ELIPSES} className="h-6 w-6 rounded-full p-1 hover:bg-neutral-200"></Icon>
      </Menu>
    </Datagrid>
  );
};

export const ProjectsList: FC = () => {
  const frameworkInputChoices = useUserFrameworkChoices();
  const countryChoices = useGadmChoices({ level: 0 });

  const filters = [
    <SearchInput key="search" source="search" alwaysOn className="search-page-admin" />,
    <SelectInput
      key="country"
      label="Country"
      source="country"
      className="select-page-admin"
      choices={countryChoices}
    />,
    <ReferenceInput
      key="organisation"
      source="organisationUuid"
      reference={modules.organisation.ResourceName}
      label="Organization"
      className="select-page-admin"
      sort={{
        field: "name",
        order: "ASC"
      }}
      perPage={100}
      filter={{ status: "approved" }}
    >
      <AutocompleteInput optionText="name" label="Organization" className="select-page-admin" />
    </ReferenceInput>,
    <SelectInput
      key="status"
      label="Status"
      source="status"
      choices={optionToChoices(getStatusOptions())}
      className="select-page-admin"
    />,
    <SelectInput
      key="status"
      label="Planting Status"
      source="plantingStatus"
      choices={optionToChoices(getPlantingStatusOptions())}
      className="select-page-admin"
    />,
    <SelectInput
      key="updateRequestStatus"
      className="select-page-admin"
      label="Change Request Status"
      source="updateRequestStatus"
      choices={optionToChoices(getChangeRequestStatusOptions())}
    />,
    <SelectInput
      key="frameworkKey"
      label="Framework"
      source="frameworkKey"
      choices={frameworkInputChoices}
      className="select-page-admin"
    />,
    <SelectInput
      key="cohort"
      label="Cohort"
      source="cohort"
      choices={optionToChoices(getProjectCohortOptions())}
      className="select-page-admin"
    />
  ];

  const { exporting, onClickExportButton, frameworkDialogProps } = useFrameworkExport(
    "projects",
    frameworkInputChoices
  );

  return (
    <>
      <Stack
        className="pb-6"
        sx={{
          gap: 1
        }}
      >
        <Text variant="text-36-bold" className="leading-none">
          Projects
        </Text>
      </Stack>

      <List actions={<ListActions onExport={onClickExportButton} />} filters={filters}>
        <AutoResetSort />
        <ProjectDataGrid />
      </List>

      <FrameworkSelectionDialog {...frameworkDialogProps} />

      <ExportProcessingAlert show={exporting} />
    </>
  );
};
