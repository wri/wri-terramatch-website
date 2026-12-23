import { Check } from "@mui/icons-material";
import { Button, Card, Grid, Stack, Typography } from "@mui/material";
import { useT } from "@transifex/react";
import { FC, useState } from "react";
import { Labeled, TextField, useShowContext } from "react-admin";

import StatusChangeModal from "@/admin/components/Dialogs/StatusChangeModal";
import ReadableStatusField from "@/admin/components/Fields/ReadableStatusField";
import { hasActiveChangeRequest } from "@/admin/utils/changeRequest";

const NurseryOverview: FC = () => {
  const t = useT();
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
          {t("Nursery Overview")}
        </Typography>

        <Stack
          sx={{
            gap: 3
          }}
        >
          <Grid
            spacing={2}
            container
            sx={{
              marginBottom: 2
            }}
          >
            <Grid size={12}>
              <Labeled label="Project">
                <TextField source="projectName" />
              </Labeled>
            </Grid>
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
        </Stack>
      </Card>

      <StatusChangeModal open={!!statusModal} status={statusModal} handleClose={() => setStatusModal(undefined)} />
    </>
  );
};

export default NurseryOverview;
