import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback } from "react";
import { Controller, useForm } from "react-hook-form";

import { loadReportingFramework } from "@/connections/ReportingFramework";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import ButtonGroup from "@/redesignComponents/actions/Buttons/ButtonGroup/ButtonGroup";
import Modal from "@/redesignComponents/containers/Modal/Modal";
import TextInput from "@/redesignComponents/Forms/Inputs/TextInput";
import { useRouter } from "@/router/useRouter";

const OPPORTUNITIES_HREF = "/opportunities";

const SUPPORT_MAILTO = `mailto:info@terramatch.org?subject=${encodeURIComponent("TerraMatch Access Code Support")}`;

const LINK_CLASS_NAME = "underline underline-offset-[0.165rem]";

type FormValues = {
  accessCode: string;
};

type AddProjectAccessCodeModalProps = {
  open: boolean;
  onClose: () => void;
};

const AddProjectAccessCodeModal: FC<AddProjectAccessCodeModalProps> = ({ open, onClose }) => {
  const t = useT();
  const router = useRouter();
  const {
    control,
    formState: { errors, isSubmitting },
    setError,
    reset,
    handleSubmit
  } = useForm<FormValues>({ defaultValues: { accessCode: "" } });

  const closeModal = useCallback(() => {
    onClose();
    reset();
  }, [onClose, reset]);

  const onSubmit = useCallback(
    async ({ accessCode }: FormValues) => {
      const { data, loadFailure } = await loadReportingFramework({ frameworkKey: accessCode.trim() });
      const projectFormUuid = data?.projectFormUuid;
      if (loadFailure != null || projectFormUuid == null) {
        setError("accessCode", { type: "validate" });
        return;
      }

      closeModal();
      await router.push(`/project/create/${projectFormUuid}`);
    },
    [closeModal, router, setError]
  );

  return (
    <Modal
      open={open}
      onClose={closeModal}
      width="30rem"
      header={
        <Text textStyle="400-bold" color="neutral.800">
          {t("Enter Access Code")}
        </Text>
      }
      content={
        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <Flex direction="column" gap={3} px={3} pt={2} pb={3}>
            <Text textStyle="400" color="neutral.900">
              {t(
                "Projects on TerraMatch are for restoration projects selected for funding. Enter {accessCode} to set up your project.",
                {
                  accessCode: (
                    <Text as="strong" textStyle="400-bold" color="neutral.900">
                      {t("your access code")}
                    </Text>
                  )
                }
              )}
            </Text>
            <Controller
              name="accessCode"
              control={control}
              rules={{ validate: value => value.trim().length > 0 }}
              render={({ field }) => (
                <TextInput
                  {...field}
                  label={t("Access Code")}
                  errorMessage={errors.accessCode != null ? t("Invalid access code, please try again") : undefined}
                  required
                  noMarginBottom
                />
              )}
            />
            <Flex direction="column" gap={1}>
              <Flex alignItems="center" gap={1} wrap="wrap">
                <Text textStyle="300" color="neutral.900">
                  {t("Don't have a code?")}
                </Text>
                <Button as="a" href={OPPORTUNITIES_HREF} variant="borderless" size="small" className={LINK_CLASS_NAME}>
                  {t("View funding opportunities")}
                </Button>
              </Flex>
              <Flex alignItems="center" gap={1} wrap="wrap">
                <Text textStyle="300" color="neutral.900">
                  {t("Need help?")}
                </Text>
                <Button as="a" href={SUPPORT_MAILTO} variant="borderless" size="small" className={LINK_CLASS_NAME}>
                  {t("Contact TerraMatch support")}
                </Button>
              </Flex>
            </Flex>
          </Flex>
        </form>
      }
      footer={
        <ButtonGroup
          buttons={[
            { id: "cancel", variant: "secondary", children: t("Cancel"), onClick: closeModal },
            { id: "submit", children: t("Continue"), loading: isSubmitting, onClick: handleSubmit(onSubmit) }
          ]}
        />
      }
    />
  );
};

export default AddProjectAccessCodeModal;
