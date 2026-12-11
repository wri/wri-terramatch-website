import { Edit, SelectArrayInput, SelectInput, SimpleForm, TextInput } from "react-admin";
import * as yup from "yup";

import { useGetUserRole } from "@/admin/hooks/useGetUserRole";
import {
  directFrameworkChoices,
  localeChoices,
  ORGANISATION_UUID_SCHEMA,
  ROLES_SCHEMA
} from "@/admin/modules/user/const";
import { validateForm } from "@/admin/utils/forms";
import { useGadmChoices } from "@/connections/Gadm";
import { UserFramework } from "@/generated/v3/userService/userServiceSchemas";

import UserOrganisationInput from "./UserOrganisationInput";
import UserRolesInput from "./UserRolesInput";
import UserTitle from "./UserTitle";

function directFrameworksToSlugs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(item => {
    if (item != null && typeof item === "object" && "slug" in item) {
      return String((item as UserFramework).slug);
    }
    return String(item);
  });
}

const normalizeFrameworksForApi = (frameworks: unknown): string[] => directFrameworksToSlugs(frameworks);

const transformUserSave = (data: Record<string, unknown>) => ({
  ...data,
  directFrameworks: normalizeFrameworksForApi(data.directFrameworks)
});

const UserEdit = () => {
  const { canManageUserRoles } = useGetUserRole();
  const countryChoices = useGadmChoices({ level: 0 });

  const schemaObject: any = {
    firstName: yup.string().nullable().required(),
    lastName: yup.string().nullable().required(),
    emailAddress: yup.string().nullable().required(),
    phoneNumber: yup.string().nullable().required(),
    jobRole: yup.string().nullable().required(),
    organisationUuid: ORGANISATION_UUID_SCHEMA
  };

  if (canManageUserRoles) {
    schemaObject.roles = ROLES_SCHEMA;
  }

  return (
    <Edit title={<UserTitle />} mutationMode="pessimistic" actions={false} transform={transformUserSave}>
      <SimpleForm validate={validateForm(yup.object(schemaObject))}>
        <TextInput source="firstName" label="First Name" fullWidth />
        <TextInput source="lastName" label="Last Name" fullWidth />
        <TextInput source="emailAddress" label="Professional Email Address" fullWidth type="email" />
        <TextInput source="phoneNumber" label="Professional Phone Number" fullWidth type="tel" />
        <TextInput source="jobRole" label="Job Title" fullWidth />
        <SelectInput source="locale" label="Locale" choices={localeChoices} fullWidth />

        {canManageUserRoles && <UserRolesInput />}
        <UserOrganisationInput />
        <SelectInput source="country" label="Country" choices={countryChoices} fullWidth />
        <SelectArrayInput
          source="directFrameworks"
          label="Direct Frameworks"
          choices={directFrameworkChoices}
          fullWidth
          format={(value: unknown) => {
            if (!Array.isArray(value)) {
              return [];
            }
            return value
              .map((item: unknown) => {
                if (typeof item === "string") {
                  return item;
                }
                if (item != null && typeof item === "object" && "slug" in item) {
                  return String((item as { slug: string }).slug);
                }
                return "";
              })
              .filter(Boolean);
          }}
          parse={(slugs: string[]) =>
            slugs.map(slug => {
              const choice = directFrameworkChoices.find(c => c.id === slug);
              return { slug, name: typeof choice?.name === "string" ? choice.name : slug };
            })
          }
        />
      </SimpleForm>
    </Edit>
  );
};

export default UserEdit;
