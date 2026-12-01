import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { Dictionary } from "lodash";
import { useRouter } from "next/router";
import { FC, useCallback } from "react";

import EntryDefaultValueRenderer from "@/components/extensive/PageElements/PageContent/components/EntryDefaultValueRenderer";
import SpecialEntryRenderer, {
  SPECIAL_ENTRY_TITLES
} from "@/components/extensive/PageElements/PageContent/components/SpecialEntryRenderer";
import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { useGetFormEntries } from "@/components/extensive/WizardForm/FormSummaryRow/getFormEntries";
import WizardFormProvider from "@/context/wizardForm.provider";
import { OrganisationFullDto } from "@/generated/v3/userService/userServiceSchemas";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import Accordion from "@/redesignComponents/containers/Accordion/Accordion";
import AccordionHeader from "@/redesignComponents/containers/Accordion/AccordionHeader";
import { EditIcon } from "@/redesignComponents/foundations/Icons";

import { getOrganisationEditUrl } from "../organisationUrls";
import { OrganisationFormSection, useOrganisationFormSections } from "../useOrganisationFormSections";

type OrganisationDetailsSectionProps = {
  section: OrganisationFormSection;
  values: Dictionary<unknown>;
  defaultOpen: boolean;
  onEdit: (sectionId: string) => void;
};

/** Sections are optional for organisations: an unstarted one offers "Add" and never shows an error. */
const OrganisationDetailsSection: FC<OrganisationDetailsSectionProps> = ({ section, values, defaultOpen, onEdit }) => {
  const t = useT();
  const { id, title, started } = section;
  const entries = useGetFormEntries({ stepId: id, values, nullText: t("Answer Not Provided") });

  return (
    <Accordion
      defaultOpen={defaultOpen}
      header={<AccordionHeader title={title} status={started ? "complete" : undefined} />}
      actions={
        <Button
          variant="secondary"
          size="small"
          leftIcon={started ? <EditIcon boxSize={4} /> : undefined}
          onClick={() => onEdit(id)}
        >
          {started ? t("Edit") : t("Add")}
        </Button>
      }
    >
      <Flex flexDirection="column" gap={3}>
        {entries.map(entry =>
          SPECIAL_ENTRY_TITLES.has(entry.title ?? "") || entry.inputType === "file" ? (
            <SpecialEntryRenderer key={entry.name ?? entry.title} entry={entry} stepId={id} />
          ) : (
            <Flex key={entry.name ?? entry.title} direction="column" gap={1}>
              <Text textStyle="300-bold" color="primary.900">
                {t("{label}:", { label: entry.title })}
              </Text>
              <EntryDefaultValueRenderer entry={entry} />
            </Flex>
          )
        )}
      </Flex>
    </Accordion>
  );
};

type OrganizationDetailsTabContentProps = {
  organization?: OrganisationFullDto;
};

const OrganizationDetailsTabContent: FC<OrganizationDetailsTabContentProps> = ({ organization }) => {
  const router = useRouter();
  const organisationUuid = organization?.uuid;
  const { isReady, fieldsProvider, values, sections } = useOrganisationFormSections(organisationUuid);

  const editSection = useCallback(
    (sectionId: string) => {
      if (organisationUuid != null) router.push(getOrganisationEditUrl(organisationUuid, sectionId));
    },
    [organisationUuid, router]
  );

  if (!isReady) return null;

  return (
    <PageContent className="gap-2 bg-theme-neutral-100 sm:px-32">
      <WizardFormProvider fieldsProvider={fieldsProvider}>
        {sections.map((section, index) => (
          <OrganisationDetailsSection
            key={section.id}
            section={section}
            values={values}
            defaultOpen={index === 0}
            onEdit={editSection}
          />
        ))}
      </WizardFormProvider>
    </PageContent>
  );
};

export default OrganizationDetailsTabContent;
