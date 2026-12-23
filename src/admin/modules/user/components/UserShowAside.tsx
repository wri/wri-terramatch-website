import { Box, Button, Divider, Grid, Stack, Typography } from "@mui/material";
import { useCallback, useState } from "react";
import { FunctionField, RaRecord, SelectField, TextField, useNotify, useRefresh, useShowContext } from "react-admin";

import Aside from "@/admin/components/Aside/Aside";
import { ConfirmationDialog } from "@/admin/components/Dialogs/ConfirmationDialog";
import SimpleChipFieldArray from "@/admin/components/Fields/SimpleChipFieldArray";
import ResetPasswordDialog from "@/admin/modules/user/components/ResetPasswordDialog";
import { sendLoginDetailsToUser, useAdminUserVerify } from "@/connections/AdminUsers";
import { sendRequestPasswordReset } from "@/connections/ResetPassword";
import { useResendVerification } from "@/connections/VerificationUser";
import { DECLARED_ENV } from "@/constants/environment";
import { UserDto } from "@/generated/v3/userService/userServiceSchemas";

import { localeChoices, userPrimaryRoleChoices } from "../const";

export const UserShowAside = () => {
  const notify = useNotify();
  const refresh = useRefresh();
  const [showResetPasswordDialog, setShowResetPasswordDialog] = useState(false);
  const [showVerifyEmailDialog, setShowVerifyEmailDialog] = useState(false);

  const { record } = useShowContext<RaRecord>();

  const uuid = record?.uuid as string;
  const [, { create: verifyUser }] = useAdminUserVerify({ uuid });

  const { create: resendVerificationEmail } = useResendVerification(
    {},
    () => {
      notify(`Verification email has been sent successfully.`, { type: "success" });
      refresh();
    },
    "Failed to resend verification email."
  );

  const handleSendPasswordResetEmail = useCallback(async () => {
    try {
      if (record?.emailAddress == null) {
        notify(`User email is not available.`, { type: "warning" });
        return;
      }
      await sendRequestPasswordReset(record.emailAddress, window.location.origin + "/auth/reset-password/");
      notify(`Reset password email has been sent successfully.`, { type: "success" });
      refresh();
    } catch (error) {
      notify(`Failed to send reset password email.`, { type: "error" });
    }
  }, [notify, record?.emailAddress, refresh]);

  return (
    <div className="user-aside">
      <Aside title="User Review">
        <Grid
          container
          spacing={2}
          sx={{
            marginY: 2
          }}
        >
          <Grid size={6}>
            <Typography variant="h6" className="admin-text-16 text-darkCustom/60">
              First Name
            </Typography>
            <TextField source="firstName" className="admin-text-16 !font-medium text-darkCustom" />
          </Grid>
          <Grid size={6}>
            <Typography variant="h6" className="admin-text-16 text-darkCustom/60">
              Last Name
            </Typography>
            <TextField source="lastName" className="admin-text-16 !font-medium text-darkCustom" />
          </Grid>
          <Grid size={6}>
            <Typography variant="h6" className="admin-text-16 text-darkCustom/60">
              Role
            </Typography>
            <SimpleChipFieldArray source="roles" choices={userPrimaryRoleChoices} />
          </Grid>
          <Grid size={6}>
            <Typography variant="h6" className="admin-text-16 text-darkCustom/60">
              Locale
            </Typography>
            <SelectField
              source="locale"
              choices={localeChoices}
              emptyText="Not Provided"
              className="admin-text-16 !font-medium text-darkCustom"
            />
          </Grid>
          <Grid size={6}>
            <Typography variant="h6" className="admin-text-16 text-darkCustom/60">
              Verified
            </Typography>
            <FunctionField
              source="emailAddressVerifiedAt"
              render={(record: UserDto) => (record.emailAddressVerifiedAt != null ? "✓" : "x")}
              className="admin-text-16 !font-medium text-darkCustom"
            />
          </Grid>
        </Grid>
        <Divider />
        <Box
          sx={{
            pt: 2
          }}
        >
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              gap: 2,
              flexWrap: "wrap"
            }}
          >
            <Button
              variant="contained"
              className={`!rounded-lg ${record?.canLogIn ? "!bg-gray-500 !text-white !opacity-50" : "!bg-primary"}`}
              onClick={async () => {
                try {
                  await sendLoginDetailsToUser(record?.emailAddress as string);
                  notify(`Login details email has been sent successfully.`, { type: "success" });
                  refresh();
                } catch (error) {
                  notify(`Failed to send login details email.`, { type: "error" });
                }
              }}
              disabled={record?.canLogIn}
            >
              Send Login Details
            </Button>
            <Button
              variant="contained"
              className="!rounded-lg !bg-primary"
              onClick={() => {
                if (record?.emailAddress == null) {
                  notify(`User email is not available.`, { type: "warning" });
                  return;
                }

                resendVerificationEmail({
                  emailAddress: record.emailAddress,
                  callbackUrl: window.location.origin + "/auth/verify/email/"
                });
              }}
            >
              Resend Verification Email
            </Button>
            <Button
              variant="contained"
              className="!rounded-lg !bg-primary"
              onClick={() => setShowVerifyEmailDialog(true)}
            >
              Verify Email
            </Button>
            <Button variant="contained" className="!rounded-lg !bg-primary" onClick={handleSendPasswordResetEmail}>
              Send Reset Password Email
            </Button>
            {DECLARED_ENV !== "prod" && (
              <Button
                variant="contained"
                className="!rounded-lg !bg-primary"
                onClick={() => setShowResetPasswordDialog(true)}
              >
                Reset Password
              </Button>
            )}
          </Stack>
        </Box>
      </Aside>
      <ResetPasswordDialog
        open={showResetPasswordDialog}
        userUUID={uuid}
        onHide={() => setShowResetPasswordDialog(false)}
      />
      <ConfirmationDialog
        open={showVerifyEmailDialog}
        title="Email Verification"
        content={`Are you sure you want to verify ${record?.email_address}?`}
        onAgree={() => {
          // @ts-expect-error empty body on a creation hook
          verifyUser();
          setShowVerifyEmailDialog(false);
          refresh();
        }}
        onDisAgree={() => setShowVerifyEmailDialog(false)}
      />
    </div>
  );
};
