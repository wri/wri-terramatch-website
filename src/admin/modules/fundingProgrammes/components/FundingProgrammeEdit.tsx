import React from "react";
import { Edit, SimpleForm, TextField } from "react-admin";

import FundingForm from "./FundingForm";
import FundingProgrammeTitle from "./FundingProgrammeTitle";
import FundingProgrammeToolbar from "./FundingProgrammeToolbar";

const FundingProgrammeEdit = () => {
  return (
    <Edit title={<FundingProgrammeTitle />} mutationMode="pessimistic">
      <TextField
        source="name"
        component="h5"
        variant="h5"
        className="mt-10"
        sx={{ marginX: "1rem", paddingTop: "1.75rem" }}
      />
      <SimpleForm noValidate sx={{ paddingY: "1.5rem" }} toolbar={<FundingProgrammeToolbar />}>
        <FundingForm />
      </SimpleForm>
    </Edit>
  );
};

export default FundingProgrammeEdit;
