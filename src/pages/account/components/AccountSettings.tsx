import { Flex, Grid } from "@chakra-ui/react";
import { yupResolver } from "@hookform/resolvers/yup";
import { useT } from "@transifex/react";
import { FC, useCallback, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import * as yup from "yup";

import PageItem from "@/components/extensive/PageElements/PageItem/PageItem";
import { useUser } from "@/connections/User";
import { UserDto } from "@/generated/v3/userService/userServiceSchemas";
import { useRequestComplete } from "@/hooks/useConnectionUpdate";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import TextInput from "@/redesignComponents/Forms/Inputs/TextInput";
import { showToast } from "@/redesignComponents/status/Toast/showToast";

import ChangePasswordModal from "./ChangePasswordModal";

const schema = yup.object({
  firstName: yup.string().trim().required(),
  lastName: yup.string().trim().required(),
  jobRole: yup.string().trim().default(""),
  phoneNumber: yup.string().trim().required()
});

type FormValues = yup.InferType<typeof schema>;

const toFormValues = ({ firstName, lastName, jobRole, phoneNumber }: UserDto): FormValues => ({
  firstName: firstName ?? "",
  lastName: lastName ?? "",
  jobRole: jobRole ?? "",
  phoneNumber: phoneNumber ?? ""
});

export interface AccountSettingsProps {
  user: UserDto;
}

const AccountSettings: FC<AccountSettingsProps> = ({ user }) => {
  const t = useT();
  const [, { update, isUpdating, updateFailure }] = useUser({ id: user.uuid });
  // The user connection is shared with the change password modal, so only react to updates sent from here.
  const isSaving = useRef(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  const {
    control,
    formState: { errors, isDirty },
    handleSubmit,
    getValues,
    reset
  } = useForm<FormValues>({ resolver: yupResolver(schema), defaultValues: toFormValues(user) });

  useRequestComplete(
    isUpdating,
    updateFailure,
    useCallback(
      failure => {
        if (!isSaving.current) return;
        isSaving.current = false;

        if (failure == null) {
          reset(getValues());
          showToast({ label: t("Your details have been saved."), type: "success", placement: "bottom" });
        } else {
          showToast({ label: t("Unable to save your details. Please try again."), type: "error", placement: "bottom" });
        }
      },
      [getValues, reset, t]
    )
  );

  const onSubmit = useCallback(
    ({ jobRole, ...values }: FormValues) => {
      isSaving.current = true;
      update({ ...values, jobRole: jobRole.length === 0 ? null : jobRole });
    },
    [update]
  );

  return (
    <PageItem title={t("Account Settings")}>
      <Flex
        as="form"
        direction="column"
        backgroundColor="neutral.100"
        padding={5}
        borderRadius={1}
        onSubmit={handleSubmit(onSubmit)}
      >
        <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} columnGap={4}>
          <Controller
            name="firstName"
            control={control}
            render={({ field }) => (
              <TextInput {...field} label={t("First Name")} errorMessage={errors.firstName?.message} required />
            )}
          />
          <Controller
            name="lastName"
            control={control}
            render={({ field }) => (
              <TextInput {...field} label={t("Last Name")} errorMessage={errors.lastName?.message} required />
            )}
          />
        </Grid>
        <Controller
          name="jobRole"
          control={control}
          render={({ field }) => <TextInput {...field} label={t("Job Title")} errorMessage={errors.jobRole?.message} />}
        />
        <Controller
          name="phoneNumber"
          control={control}
          render={({ field }) => (
            <TextInput
              {...field}
              type="tel"
              label={t("WhatsApp Number")}
              errorMessage={errors.phoneNumber?.message}
              required
            />
          )}
        />
        <TextInput label={t("Email Address")} value={user.emailAddress} disabled readOnly required />
        <TextInput label={t("Password")} placeholder="••••••••••••" disabled readOnly required noMarginBottom />
        <Flex justifyContent="space-between" alignItems="flex-end" gap={4} marginTop={2}>
          <Button type="button" variant="borderless" size="small" onClick={() => setIsChangePasswordOpen(true)}>
            {t("Change password")}
          </Button>
          <Button type="submit" variant="secondary" size="small" disabled={!isDirty || isUpdating}>
            {t("Save Details")}
          </Button>
        </Flex>
      </Flex>
      <ChangePasswordModal
        userUuid={user.uuid}
        open={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </PageItem>
  );
};

export default AccountSettings;
