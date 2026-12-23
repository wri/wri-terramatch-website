import { Button, Card, Divider, Stack, SxProps, Theme, Typography } from "@mui/material";
import { FC, useState } from "react";
import { Labeled, NumberField, useBasename, useShowContext } from "react-admin";
import { useNavigate } from "react-router";

import { AddManagerDialog } from "@/admin/components/Dialogs/AddManagerDialog";
import { InviteMonitoringPartnerDialog } from "@/admin/components/Dialogs/InviteMonitoringPartnerDialog";
import modules from "@/admin/modules";
import { downloadProjectSitePolygonsGeoJson } from "@/components/elements/Map-mapbox/utils";
import { SupportedEntity } from "@/connections/Entity";
import { ContextCondition } from "@/context/ContextCondition";
import { Framework } from "@/context/framework.provider";
import { entityExportAll } from "@/generated/v3/entityService/entityServiceComponents";
import { v3EntityName } from "@/helpers/entity";
import Log from "@/utils/log";

const QuickActions: FC = () => {
  const { record } = useShowContext();
  const basename = useBasename();
  const [invitePartnerDialogOpen, setInvitePartnerDialogOpen] = useState(false);
  const [addManagerDialogOpen, setAddManagerDialogOpen] = useState(false);
  const navigate = useNavigate();

  const handleExport = async (
    entity: "project-reports" | "sites" | "nurseries" | "shapefiles" | "site-reports" | "nursery-reports"
  ) => {
    if (!record) return;

    if (entity === "shapefiles") {
      try {
        await downloadProjectSitePolygonsGeoJson(record.uuid, record.name);
      } catch (error) {
        Log.error("Failed to download project polygons:", error);
      }
    } else {
      try {
        await entityExportAll.downloadFile({
          pathParams: { entity: v3EntityName(entity) as SupportedEntity },
          queryParams: { projectUuid: record.uuid }
        });
      } catch (error) {
        Log.error("Failed to download entity CSV:", error);
      }
    }
  };

  const handleNavigate = (view: keyof typeof modules, params?: object) => {
    if (!record) return;

    const queryParams = new URLSearchParams({
      ...params,
      order: "ASC",
      page: "1",
      perPage: "10",
      sort: "id"
    }).toString();

    navigate(`${basename}/${view}?${queryParams}`);
  };

  const inlineLabelSx: SxProps<Theme> = {
    flexDirection: "row",
    justifyContent: "space-between"
  };

  return (
    <Card sx={{ padding: 3.75 }}>
      <Typography
        variant="h5"
        sx={{
          marginBottom: 2
        }}
      >
        Quick Actions
      </Typography>

      <Divider sx={{ marginBottom: 2 }} />

      <Stack
        sx={{
          gap: 3
        }}
      >
        <Labeled label="Total Sites" sx={inlineLabelSx}>
          <NumberField source="totalSites" />
        </Labeled>
        <Button
          variant="outlined"
          onClick={() =>
            handleNavigate("site", {
              displayedFilters: JSON.stringify({ projectUuid: true }),
              filter: JSON.stringify({ projectUuid: record.uuid })
            })
          }
        >
          View Sites
        </Button>
        <Button variant="outlined" onClick={() => handleExport("site-reports")}>
          Export Site Reports
        </Button>
        <Button variant="outlined" onClick={() => handleExport("shapefiles")}>
          Download Polygons
        </Button>
        <Divider sx={{ marginBottom: 2 }} />
      </Stack>

      <ContextCondition frameworksHide={[Framework.PPC]}>
        <Stack
          sx={{
            gap: 3
          }}
        >
          <Labeled label="Total Nurseries" sx={inlineLabelSx}>
            <NumberField source="totalNurseries" />
          </Labeled>
          <Button
            variant="outlined"
            onClick={() =>
              handleNavigate("nursery", {
                displayedFilters: JSON.stringify({ projectUuid: true }),
                filter: JSON.stringify({ projectUuid: record.uuid })
              })
            }
          >
            View Nurseries
          </Button>
          <Button variant="outlined" onClick={() => handleExport("nursery-reports")}>
            Export Nursery Reports
          </Button>
          <Divider sx={{ marginBottom: 2 }} />
        </Stack>
      </ContextCondition>

      <Stack
        sx={{
          gap: 3
        }}
      >
        <Labeled label="Total Project Reports" sx={inlineLabelSx}>
          <NumberField source="totalProjectReports" />
        </Labeled>
        <Labeled label="Total Overdue Reports" sx={inlineLabelSx}>
          <NumberField source="totalOverdueReports" />
        </Labeled>
        <Button
          variant="outlined"
          onClick={() =>
            handleNavigate("projectReport", {
              displayedFilters: JSON.stringify({ projectUuid: true }),
              filter: JSON.stringify({ projectUuid: record.uuid })
            })
          }
        >
          View Reports
        </Button>
        <Button variant="outlined" onClick={() => handleExport("project-reports")}>
          Export Project Reports
        </Button>
        <Button variant="outlined" onClick={() => navigate("./4")}>
          Add Monitored Data
        </Button>
        <Button variant="outlined" onClick={() => setInvitePartnerDialogOpen(true)}>
          Add Monitoring partner
        </Button>
        <Button variant="outlined" onClick={() => setAddManagerDialogOpen(true)}>
          Add Project Manager
        </Button>
      </Stack>
      <InviteMonitoringPartnerDialog
        open={invitePartnerDialogOpen}
        handleClose={() => setInvitePartnerDialogOpen(false)}
      />
      <AddManagerDialog open={addManagerDialogOpen} handleClose={() => setAddManagerDialogOpen(false)} />
    </Card>
  );
};

export default QuickActions;
