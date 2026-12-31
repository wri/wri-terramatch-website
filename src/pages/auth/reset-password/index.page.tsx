import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import * as yup from "yup";

import { sendRequestPasswordReset, useRequestPassword } from "@/connections/ResetPassword";
import { PASSWORD_RESET_CONFIRM_EMAIL_KEY } from "@/constants/confirmEmailStorage";
import { useValueChanged } from "@/hooks/useValueChanged";
import RequestResetForm from "@/pages/auth/reset-password/components/RequestResetForm";
import { useRouter } from "@/router/useRouter";

import LoginLayout from "../layout";

const RequestResetDataSchema = yup.object({
  email: yup.string().email().required()
});

export type RequestResetData = yup.InferType<typeof RequestResetDataSchema>;

const RequestResetPage = () => {
  const form = useForm<RequestResetData>({
    resolver: yupResolver(RequestResetDataSchema),
    mode: "onSubmit"
  });

  const router = useRouter();
  const isAdmin = router.asPath.includes("/admin");

  const baseAuthPath = isAdmin ? "/admin/auth" : "/auth";

  const [, { isLoading, requestFailed, isSuccess, requestEmail }] = useRequestPassword();

  useValueChanged(isSuccess, () => {
    if (isSuccess) {
      sessionStorage.setItem(PASSWORD_RESET_CONFIRM_EMAIL_KEY, requestEmail);
      router.push(`${baseAuthPath}/reset-password/confirm`);
    }
  });

  const handleSave = async (data: RequestResetData) => {
    sendRequestPasswordReset(data.email, window.location.origin + `${baseAuthPath}/reset-password`);
  };

  return (
    <LoginLayout>
      <RequestResetForm form={form} loading={isLoading} handleSave={handleSave} apiError={requestFailed} />
    </LoginLayout>
  );
};

export default RequestResetPage;
