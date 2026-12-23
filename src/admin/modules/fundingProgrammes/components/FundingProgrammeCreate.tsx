import { Typography } from "@mui/material";
import { Create, SimpleForm } from "react-admin";

import FundingForm from "./FundingForm";

export const FundingProgrammeCreate = () => (
  <Create>
    <Typography
      variant="h5"
      sx={{
        marginX: "1rem",
        marginTop: "1.75rem"
      }}
    >
      Create Funding Programme
    </Typography>
    <SimpleForm defaultValues={{ stages: [] }} noValidate sx={{ paddingY: "1.5rem" }}>
      <FundingForm />
    </SimpleForm>
  </Create>
);

export default FundingProgrammeCreate;
