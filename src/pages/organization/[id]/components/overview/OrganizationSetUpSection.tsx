import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import { EditIcon } from "@/redesignComponents/foundations/Icons";
import { ProgressSteps } from "@/redesignComponents/status/ProgressIndicator/ProgressSteps";
import { StepProps } from "@/redesignComponents/status/ProgressIndicator/types";

import { OrganisationFormSection } from "../useOrganisationFormSections";

type OrganizationSetUpSectionProps = {
  sections: OrganisationFormSection[];
  onEditSection: (sectionId: string) => void;
};

/** Organisation sections are optional, so an unstarted one is shown as available to add, never as an error. */
const OrganizationSetUpSection: FC<OrganizationSetUpSectionProps> = ({ sections, onEditSection }) => {
  const t = useT();

  const progressSteps = useMemo<StepProps[]>(
    () =>
      sections.map(({ id, title, started }, index) => ({
        index: index + 1,
        status: started ? "completed" : "available",
        label: title,
        onClick: () => onEditSection(id),
        actions: (
          <Button
            type="button"
            variant="borderless"
            size="small"
            leftIcon={started ? <EditIcon boxSize={3} /> : undefined}
            onClick={() => onEditSection(id)}
          >
            {started ? t("Edit") : t("Add")}
          </Button>
        )
      })),
    [onEditSection, sections, t]
  );

  return <ProgressSteps steps={progressSteps} />;
};

export default OrganizationSetUpSection;
