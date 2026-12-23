import { Typography } from "@mui/material";
import { Create, SimpleForm } from "react-admin";

import { FormBuilderForm } from "@/admin/modules/form/components/FormBuilder";

export const FormCreate = () => {
  return (
    <Create>
      <Typography
        variant="h5"
        sx={{
          marginX: "1rem",
          marginTop: "1.75rem"
        }}
      >
        Create Form
      </Typography>
      <SimpleForm defaultValues={{ steps: [{}] }} noValidate sx={{ paddingY: "1.5rem" }}>
        <FormBuilderForm />
      </SimpleForm>
    </Create>
  );
};
