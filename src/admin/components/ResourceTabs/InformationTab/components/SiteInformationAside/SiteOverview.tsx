import { Check } from "@mui/icons-material";
import { Button, Card, Grid, Stack } from "@mui/material";
import { FC, useState } from "react";
import { BooleanField, FunctionField, Labeled, TextField, useShowContext } from "react-admin";

import StatusChangeModal from "@/admin/components/Dialogs/StatusChangeModal";
import FrameworkField from "@/admin/components/Fields/FrameworkField";
import ReadablePlantingStatusField from "@/admin/components/Fields/ReadablePlantingStatusField";
import ReadableStatusField from "@/admin/components/Fields/ReadableStatusField";
import { hasActiveChangeRequest } from "@/admin/utils/changeRequest";
import Text from "@/components/elements/Text/Text";
import { ContextCondition } from "@/context/ContextCondition";
import { Framework } from "@/context/framework.provider";
import { SiteFullDto } from "@/generated/v3/entityService/entityServiceSchemas";

const SiteOverview: FC = () => {
  const [statusModal, setStatusModal] = useState<"approved" | "information-required" | undefined>();
  const { record } = useShowContext<SiteFullDto & { id: string }>();

  return (
    <>
      <Card sx={{ padding: 3.75 }} className="!shadow-none">
        <Text variant="text-16-semibold" className="mb-6 text-darkCustom">
          Site Overview
        </Text>

        <Stack
          sx={{
            gap: 3
          }}
        >
          <Labeled label="Site" className="label-field-aside">
            <TextField source="name" />
          </Labeled>

          <ContextCondition frameworksShow={[Framework.PPC]}>
            <Labeled label="ID" className="label-field-aside">
              <TextField source="ppcExternalId" />
            </Labeled>
          </ContextCondition>

          <Grid
            spacing={2}
            container
            sx={{
              marginBottom: 2
            }}
          >
            <Grid size={6}>
              <Labeled label="Framework" className="label-field-aside">
                <FrameworkField prop="frameworkKey" />
              </Labeled>
            </Grid>

            <Grid size={6}>
              <Labeled label="Site Type" className="label-field-aside">
                <FunctionField
                  source="control_site"
                  label="Site Type"
                  render={(record: any) => (record.control_site ? "Control Site" : "Site")}
                />
              </Labeled>
            </Grid>

            <Grid size={6}>
              <Labeled label="Monitored Data" className="label-field-aside">
                <BooleanField source="has_monitoring_data" looseValue />
              </Labeled>
            </Grid>

            <Grid size={6}>
              <Labeled label="Status" className="label-field-aside">
                <ReadableStatusField prop="status" />
              </Labeled>
            </Grid>

            <Grid size={4}>
              <Labeled label="Change Request Status">
                <ReadableStatusField prop="updateRequestStatus" />
              </Labeled>
            </Grid>

            <Grid size={6}>
              <Labeled label="Planting Status" className="label-field-aside">
                <ReadablePlantingStatusField prop="plantingStatus" />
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
              className="button-aside-page-admin"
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
              className="button-aside-page-admin"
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

export default SiteOverview;
