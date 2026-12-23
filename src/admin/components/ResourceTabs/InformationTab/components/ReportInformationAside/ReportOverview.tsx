import { Check } from "@mui/icons-material";
import { Button, Card, Grid, Stack, Typography } from "@mui/material";
import { FC, useState } from "react";
import { DateField, Labeled, TextField, useShowContext } from "react-admin";

import StatusChangeModal from "@/admin/components/Dialogs/StatusChangeModal";
import FrameworkField from "@/admin/components/Fields/FrameworkField";
import ReadableStatusField from "@/admin/components/Fields/ReadableStatusField";
import { hasActiveChangeRequest } from "@/admin/utils/changeRequest";
import { DECLARED_ENV } from "@/constants/environment";

const ReportOverview: FC<{ parent?: { label: string; source: string } }> = ({ parent }) => {
  const [statusModal, setStatusModal] = useState<
    "approved" | "information-required" | "reminder" | "due" | undefined
  >();

  const { record } = useShowContext();
  const reportActionDisabled = hasActiveChangeRequest(record?.updateRequestStatus);

  return (
    <>
      <Card sx={{ padding: 3.75 }}>
        <Typography
          variant="h5"
          sx={{
            marginBottom: 3.75
          }}
        >
          Report Overview
        </Typography>

        <Stack
          sx={{
            gap: 3
          }}
        >
          {parent && parent.label !== "Financial Report" && parent.label !== "Disturbance Report" && (
            <Labeled label={parent.label}>
              <TextField source={parent.source} />
            </Labeled>
          )}
          {record?.projectName && (
            <Labeled label="Project">
              <TextField source="projectName" />
            </Labeled>
          )}

          {parent?.label !== "Socio-Economic Report" && (
            <Labeled label="Organisation">
              <TextField source="organisationName" />
            </Labeled>
          )}

          <Grid
            spacing={2}
            container
            sx={{
              marginBottom: 2
            }}
          >
            {record?.frameworkKey && (
              <Grid size={4}>
                <Labeled label="Framework">
                  <FrameworkField prop="frameworkKey" />
                </Labeled>
              </Grid>
            )}

            <Grid size={4}>
              <Labeled label="Status">
                <ReadableStatusField prop="status" />
              </Labeled>
            </Grid>

            <Grid size={4}>
              <Labeled label="Change Request Status">
                <ReadableStatusField prop="updateRequestStatus" />
              </Labeled>
            </Grid>

            {record?.dueAt && parent?.label !== "Disturbance Report" && (
              <Grid size={4}>
                <Labeled label="Due Date">
                  <DateField source="dueAt" label="Due Date" locales="en-GB" />
                </Labeled>
              </Grid>
            )}
          </Grid>

          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              gap: 2,
              flexWrap: "wrap"
            }}
          >
            <Button
              variant="outlined"
              disabled={
                reportActionDisabled ||
                record?.status === "information-required" ||
                record?.status === "draft" ||
                record?.status === "due"
              }
              onClick={() => setStatusModal("information-required")}
            >
              Request More Info
            </Button>
            <Button
              variant="contained"
              startIcon={<Check />}
              disabled={
                reportActionDisabled ||
                record?.status === "approved" ||
                record?.status === "draft" ||
                record?.status === "information-required" ||
                record?.status === "due"
              }
              onClick={() => setStatusModal("approved")}
            >
              Approve
            </Button>
            {DECLARED_ENV !== "prod" && parent?.label !== "Disturbance Report" && (
              <Button variant="outlined" disabled={reportActionDisabled} onClick={() => setStatusModal("due")}>
                Reset Report
              </Button>
            )}
            {parent?.label !== "Disturbance Report" && (
              <Button variant="outlined" onClick={() => setStatusModal("reminder")}>
                Reminder
              </Button>
            )}
          </Stack>
        </Stack>
      </Card>

      <StatusChangeModal open={!!statusModal} status={statusModal} handleClose={() => setStatusModal(undefined)} />
    </>
  );
};

export default ReportOverview;
