import { Flex, Text } from "@chakra-ui/react";
import { yupResolver } from "@hookform/resolvers/yup";
import { useT } from "@transifex/react";
import { FC, useCallback, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import * as yup from "yup";

import { useUser } from "@/connections/User";
import { useRequestComplete } from "@/hooks/useConnectionUpdate";
import ButtonGroup from "@/redesignComponents/actions/Buttons/ButtonGroup/ButtonGroup";
import Modal from "@/redesignComponents/containers/Modal/Modal";
import Password from "@/redesignComponents/Forms/Inputs/Password";
import { showToast } from "@/redesignComponents/status/Toast/showToast";
import Link from "@/router/Link";

// Matches the password rules enforced by the BE (IsValidPassword in the user service).
const PASSWORD_MIN_LENGTH = 8;

const schema = yup.object({
  currentPassword: yup.string().required(),
  password: yup.string().required().min(PASSWORD_MIN_LENGTH).matches(/[A-Z]/).matches(/[a-z]/).matches(/[0-9]/),
  confirmPassword: yup.string().required()
});

type FormValues = yup.InferType<typeof schema>;

export interface ChangePasswordModalProps {
  userUuid: string;
  open: boolean;
  onClose: () => void;
}

const ChangePasswordModal: FC<ChangePasswordModalProps> = ({ userUuid, open, onClose }) => {
  const t = useT();
  const [, { update, isUpdating, updateFailure }] = useUser({ id: userUuid });
  // The user connection is shared with the account settings form, so only react to updates sent from here.
  const isSubmitting = useRef(false);

  const {
    control,
    formState: { errors },
    handleSubmit,
    reset,
    setError,
    watch
  } = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" }
  });

  const hideModal = useCallback(() => {
    onClose();
    reset();
  }, [onClose, reset]);

  useRequestComplete(
    isUpdating,
    updateFailure,
    useCallback(
      failure => {
        if (!isSubmitting.current) return;
        isSubmitting.current = false;

        if (failure == null) {
          showToast({ label: t("Your password has been changed."), type: "success", placement: "bottom" });
          hideModal();
        } else if ([failure.message].flat().some(message => message.includes("currentPassword is incorrect"))) {
          setError("currentPassword", { message: t("Your current password is incorrect.") });
        } else {
          showToast({
            label: t("Unable to change your password. Please try again."),
            type: "error",
            placement: "bottom"
          });
        }
      },
      [hideModal, setError, t]
    )
  );

  const onSubmit = useCallback(
    ({ currentPassword, password, confirmPassword }: FormValues) => {
      if (password !== confirmPassword) {
        setError("confirmPassword", { message: t("Passwords must match.") });
        return;
      }

      isSubmitting.current = true;
      update({ currentPassword, password });
    },
    [setError, t, update]
  );

  const [currentPassword, password, confirmPassword] = watch(["currentPassword", "password", "confirmPassword"]);
  const isComplete = currentPassword.length > 0 && password.length > 0 && confirmPassword.length > 0;

  return (
    <Modal
      open={open}
      onClose={hideModal}
      size="medium"
      header={
        <Text textStyle="400-bold" color="neutral.800">
          {t("Change your Password")}
        </Text>
      }
      content={
        <Flex direction="column" gap={4}>
          <Flex direction="column" gap={2}>
            <Controller
              name="currentPassword"
              control={control}
              render={({ field: { onChange } }) => (
                <Password
                  label={t("Current Password")}
                  onChange={({ password }) => onChange(password)}
                  errorMessage={errors.currentPassword?.message}
                  hideValidations
                  required
                />
              )}
            />
            <Link href="/auth/reset-password">
              <Text as="span" textStyle="200-bold" color="neutral.900">
                {t("Forgot your password?")}
              </Text>
            </Link>
          </Flex>
          <Controller
            name="password"
            control={control}
            render={({ field: { onChange } }) => (
              <Password
                label={t("New Password")}
                onChange={({ password }) => onChange(password)}
                errorMessage={
                  errors.password == null
                    ? undefined
                    : t(
                        "The password must contain at least {minLength} characters, including uppercase letters, lowercase letters and numbers.",
                        { minLength: PASSWORD_MIN_LENGTH }
                      )
                }
                minLength={PASSWORD_MIN_LENGTH}
                disabledRules={{ specialCharacters: true }}
                required
              />
            )}
          />
          <Controller
            name="confirmPassword"
            control={control}
            render={({ field: { onChange } }) => (
              <Password
                label={t("Confirm New Password")}
                onChange={({ password }) => onChange(password)}
                errorMessage={errors.confirmPassword?.message}
                hideValidations
                required
              />
            )}
          />
        </Flex>
      }
      footer={
        <ButtonGroup
          buttons={[
            { id: "cancel", variant: "secondary", children: t("Cancel"), onClick: hideModal },
            {
              id: "submit",
              children: t("Submit"),
              disabled: !isComplete || isUpdating,
              onClick: handleSubmit(onSubmit)
            }
          ]}
        />
      }
    />
  );
};

export default ChangePasswordModal;
