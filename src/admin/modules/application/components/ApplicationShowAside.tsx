import { Box, Button, Divider, Grid, Stack } from "@mui/material";
import { useState } from "react";
import { FunctionField, Labeled, TextField, useRecordContext, useShowContext } from "react-admin";

import { ApplicationShowRecord } from "@/admin/apiProvider/dataProviders/applicationDataProvider";
import Aside from "@/admin/components/Aside/Aside";

import ApplicationRequestMoreInfoModal from "./ApplicationChangeStatusModal";
import { statusChoices } from "./ApplicationList";

export type status = "approved" | "information-required" | "rejected";

const ApplicationShowAside = () => {
  const [shouldRequestMessageWithStatus, setShouldRequestMessageWithStatus] = useState<status | null>(null);

  const { isLoading } = useShowContext();

  const application = useRecordContext<ApplicationShowRecord>();

  const handleClose = () => {
    setShouldRequestMessageWithStatus(null);
  };

  const currentStatus = application?.currentSubmission?.status;

  return (
    <>
      <Aside title="Overview">
        <Grid
          container
          spacing={2}
          sx={{
            marginY: 2
          }}
        >
          <Grid size={6}>
            <Labeled label="Organisation">
              <TextField source="organisationName" />
            </Labeled>
          </Grid>
          <Grid size={6}>
            <Labeled>
              <FunctionField
                label="Status"
                source="currentSubmission.status"
                render={(record: any) =>
                  statusChoices.find(status => status.id === record?.currentSubmission?.status)?.name ||
                  record?.currentSubmission?.status
                }
                sortable={false}
              />
            </Labeled>
          </Grid>
          <Grid size={12}>
            <Labeled label="Stage">
              <TextField source="currentSubmission.stageName" />
            </Labeled>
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
              onClick={() => setShouldRequestMessageWithStatus("approved")}
              disabled={isLoading || currentStatus !== "pending-approval"}
            >
              Approve
            </Button>
            <Button
              variant="outlined"
              onClick={() => setShouldRequestMessageWithStatus("information-required")}
              disabled={isLoading || currentStatus !== "pending-approval"}
            >
              Request More Information
            </Button>
            <Button
              variant="outlined"
              color="error"
              onClick={() => setShouldRequestMessageWithStatus("rejected")}
              disabled={isLoading || currentStatus !== "pending-approval"}
            >
              Reject
            </Button>
          </Stack>
        </Box>
      </Aside>

      <ApplicationRequestMoreInfoModal
        handleClose={handleClose}
        open={Boolean(shouldRequestMessageWithStatus)}
        status={shouldRequestMessageWithStatus}
      />
    </>
  );
};

export default ApplicationShowAside;
