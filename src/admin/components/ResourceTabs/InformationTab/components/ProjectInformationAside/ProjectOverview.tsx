import { Check } from "@mui/icons-material";
import { Box, Button, Card, Divider, Grid, Stack, Typography } from "@mui/material";
import { FC, useState } from "react";
import { Labeled, TextField, useShowContext } from "react-admin";

import StatusChangeModal from "@/admin/components/Dialogs/StatusChangeModal";
import FrameworkField from "@/admin/components/Fields/FrameworkField";
import ReadablePlantingStatusField from "@/admin/components/Fields/ReadablePlantingStatusField";
import ReadableStatusField from "@/admin/components/Fields/ReadableStatusField";
import PolygonHandoffSummary from "@/admin/components/ResourceTabs/AuditLogTab/components/PolygonHandoffSummary";
import { hasActiveChangeRequest } from "@/admin/utils/changeRequest";

const ProjectOverview: FC = () => {
  const [statusModal, setStatusModal] = useState<"approved" | "information-required" | undefined>();
  const { record } = useShowContext();

  return (
    <>
      <Card sx={{ padding: 3.75 }}>
        <Typography
          variant="h5"
          sx={{
            marginBottom: 3.75
          }}
        >
          Project Overview
        </Typography>

        <Grid
          spacing={2}
          container
          sx={{
            marginBottom: 2
          }}
        >
          <Grid size={8}>
            <Labeled label="Organisation">
              <TextField source="organisationName" />
            </Labeled>
          </Grid>

          <Grid size={4}>
            <Labeled label="Status">
              <ReadableStatusField prop="status" />
            </Labeled>
          </Grid>

          <Grid size={4}>
            <Labeled label="Framework">
              <FrameworkField prop="frameworkKey" />
            </Labeled>
          </Grid>

          <Grid size={4}>
            <Labeled label="Change Request Status">
              <ReadableStatusField prop="updateRequestStatus" />
            </Labeled>
          </Grid>

          <Grid size={4}>
            <Labeled label="Planting Status">
              <ReadablePlantingStatusField prop="plantingStatus" />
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
            sx={{
              gap: 2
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
                variant="outlined"
                disabled={
                  record?.status === "information-required" ||
                  record?.status === "draft" ||
                  hasActiveChangeRequest(record?.updateRequestStatus)
                }
                onClick={() => setStatusModal("information-required")}
              >
                Request More Info
              </Button>
              <Button
                variant="contained"
                startIcon={<Check />}
                disabled={
                  record?.status === "approved" ||
                  record?.status === "draft" ||
                  record?.status === "information-required" ||
                  hasActiveChangeRequest(record?.updateRequestStatus)
                }
                onClick={() => setStatusModal("approved")}
              >
                Approve
              </Button>
            </Stack>
            <PolygonHandoffSummary
              polygonDataSubmission={record.polygonDataSubmission}
              readyForBaseline={record.readyForBaseline}
            />
          </Stack>
        </Box>
      </Card>

      <StatusChangeModal open={!!statusModal} status={statusModal} handleClose={() => setStatusModal(undefined)} />
    </>
  );
};

export default ProjectOverview;
