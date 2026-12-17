import { Check, PriorityHigh } from "@mui/icons-material";
import { Box, Button, Card, Grid, Stack, Typography } from "@mui/material";
import { pink } from "@mui/material/colors";
import { FC, useCallback, useMemo, useState } from "react";
import {
  FunctionField,
  Labeled,
  TabbedShowLayout,
  TabProps,
  TextField,
  useShowContext,
  WrapperField
} from "react-admin";

import ChangeRow from "@/admin/components/ResourceTabs/ChangeRequestsTab/ChangeRow";
import useFormChanges from "@/admin/components/ResourceTabs/ChangeRequestsTab/useFormChanges";
import List from "@/components/extensive/List/List";
import { FormEntity, useUpdateRequest } from "@/connections/Form";
import { useApiFieldsProvider } from "@/context/wizardForm.provider";
import { canEntityHaveChangeRequest } from "@/helpers/entity";
import { Entity, SingularEntityName } from "@/types/common";

import ChangeRequestRequestMoreInfoModal, { IStatus } from "./MoreInformationModal";

interface IProps extends Omit<TabProps, "label" | "children"> {
  label?: string;
  entity: FormEntity;
  singularEntity: SingularEntityName;
}

const ChangeRequestsTab: FC<IProps> = ({ label, entity, singularEntity, ...rest }) => {
  const ctx = useShowContext();
  const [statusToChangeTo, setStatusToChangeTo] = useState<IStatus>();

  const enabled = entity != null && ctx?.record?.uuid != null;
  const [updateRequestLoaded, { data: latestUpdateRequest }] = useUpdateRequest({
    entity,
    uuid: ctx?.record?.uuid,
    enabled
  });
  // The BE only serves the current (not yet approved) update request. Approving one leaves the
  // approved record from the update response in the cache, but there is nothing left to review.
  const updateRequest = latestUpdateRequest?.status === "approved" ? undefined : latestUpdateRequest;
  const [providerLoaded, fieldsProvider] = useApiFieldsProvider(updateRequest?.formUuid);

  const entityDef = useMemo(
    () => ({ entityName: entity, entityUUID: ctx?.record?.uuid ?? "" } as Entity),
    [ctx?.record?.uuid, entity]
  );
  const formChanges = useFormChanges(
    fieldsProvider,
    updateRequest?.entityAnswers,
    updateRequest?.updateRequestAnswers,
    entityDef
  );
  const numFieldsAffected = useMemo(
    () =>
      formChanges.reduce((sum, stepChange) => {
        return sum + stepChange.changes.filter(({ newValue }) => newValue != null).length;
      }, 0),
    [formChanges]
  );

  const handleStatusUpdate = useCallback((type: IStatus) => {
    setStatusToChangeTo(type);
  }, []);
  const entityAllowsChangeRequest = canEntityHaveChangeRequest(ctx.record?.status);
  const changeRequestClosed = ["information-required", "draft"].includes(updateRequest?.status ?? "");

  const icon = updateRequest?.status === "pending-approval" ? <PriorityHigh sx={{ color: pink[500] }} /> : undefined;

  const providerLoading = !updateRequestLoaded || (updateRequest != null && !providerLoaded);
  if (ctx.isLoading || providerLoading) return null;

  return (
    <>
      <TabbedShowLayout.Tab
        style={{ flexDirection: "row", minHeight: "unset" }}
        icon={icon}
        label={label ?? "Change Requests"}
        {...rest}
      >
        {updateRequest != null ? (
          <Grid container spacing={2}>
            <Grid size={8}>
              <List
                className="space-y-8"
                items={formChanges}
                render={stepChange => <ChangeRow key={stepChange.stepTitle} stepChange={stepChange} />}
              />
            </Grid>
            <Grid size={4}>
              <Card sx={{ padding: 4 }}>
                <Grid spacing={2} container>
                  <Grid size={12}>
                    <Typography variant="h5" component="h3" className="capitalize">
                      Change requests
                    </Typography>
                  </Grid>
                  <Grid size={12}>
                    <Labeled label="Organisation">
                      <TextField source="organisation.name" />
                    </Labeled>
                  </Grid>

                  <Grid size={6}>
                    <Labeled label="Status">
                      <FunctionField
                        render={() => {
                          switch (updateRequest.status) {
                            case "draft":
                              return "Draft";
                            case "pending-approval":
                              return "Pending Approval";
                            case "information-required":
                              return "Information Required";
                            default:
                              return "-";
                          }
                        }}
                      />
                    </Labeled>
                  </Grid>

                  <Grid size={6}>
                    <Labeled label="Fields Affected">
                      <WrapperField>{numFieldsAffected}</WrapperField>
                    </Labeled>
                  </Grid>
                </Grid>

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
                      startIcon={<Check />}
                      disabled={
                        !entityAllowsChangeRequest ||
                        ["draft", "information-required"].includes(updateRequest.status ?? "")
                      }
                      onClick={() => handleStatusUpdate("approved")}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="outlined"
                      disabled={!entityAllowsChangeRequest || changeRequestClosed}
                      onClick={() => handleStatusUpdate("information-required")}
                    >
                      Request More Information
                    </Button>
                  </Stack>
                </Box>
              </Card>
            </Grid>
          </Grid>
        ) : (
          <Card sx={{ padding: 4 }}>
            <Typography variant="h5" component="h3" sx={{ marginBottom: 2 }}>
              No Change request
            </Typography>
            <Typography>
              This {singularEntity.replaceAll("-", " ")} does not have any pending change requests. If a project
              developer requests a change, you will be able to view the request here.
            </Typography>
          </Card>
        )}
      </TabbedShowLayout.Tab>

      {statusToChangeTo != null && latestUpdateRequest != null ? (
        <ChangeRequestRequestMoreInfoModal
          open
          status={statusToChangeTo}
          entity={entity}
          handleClose={() => {
            setStatusToChangeTo(undefined);
          }}
          fieldsProvider={fieldsProvider}
        />
      ) : null}
    </>
  );
};

export default ChangeRequestsTab;
