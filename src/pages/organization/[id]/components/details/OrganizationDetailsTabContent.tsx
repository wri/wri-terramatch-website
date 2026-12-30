import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { Dictionary } from "lodash";
import { FC, useCallback, useEffect, useRef } from "react";

import EntryDefaultValueRenderer from "@/components/extensive/PageElements/PageContent/components/EntryDefaultValueRenderer";
import SpecialEntryRenderer, {
  SPECIAL_ENTRY_TITLES
} from "@/components/extensive/PageElements/PageContent/components/SpecialEntryRenderer";
import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { useGetFormEntries } from "@/components/extensive/WizardForm/FormSummaryRow/getFormEntries";
import { EMPTY_ANSWER_TEXT } from "@/components/extensive/WizardForm/FormSummaryRow/types";
import WizardFormProvider from "@/context/wizardForm.provider";
import { OrganisationFullDto } from "@/generated/v3/userService/userServiceSchemas";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import Accordion from "@/redesignComponents/containers/Accordion/Accordion";
import AccordionHeader from "@/redesignComponents/containers/Accordion/AccordionHeader";
import { EditIcon } from "@/redesignComponents/foundations/Icons";
import { useRouter } from "@/router/useRouter";

import { getOrganisationEditUrl } from "../organisationUrls";
import { OrganisationFormSection, useOrganisationFormSections } from "../useOrganisationFormSections";

type OrganisationDetailsSectionProps = {
  section: OrganisationFormSection;
  values: Dictionary<unknown>;
  defaultOpen: boolean;
  /** The field to scroll to once this section's entries have rendered. */
  focusFieldName?: string;
  onEdit: (sectionId: string) => void;
};

const OrganisationDetailsSection: FC<OrganisationDetailsSectionProps> = ({
  section,
  values,
  defaultOpen,
  focusFieldName,
  onEdit
}) => {
  const t = useT();
  const { id, title, started } = section;
  // Entries load asynchronously, so the scroll waits for the focused entry to be rendered.
  const entries = useGetFormEntries({ stepId: id, values, nullText: EMPTY_ANSWER_TEXT });
  const hasFocusEntry = entries.some(({ name }) => name === focusFieldName);
  const focusEntryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hasFocusEntry) focusEntryRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [hasFocusEntry]);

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
            <Flex
              key={entry.name ?? entry.title}
              ref={entry.name === focusFieldName ? focusEntryRef : undefined}
              direction="column"
              gap={1}
            >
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
  focusFieldName?: string;
};

const OrganizationDetailsTabContent: FC<OrganizationDetailsTabContentProps> = ({ organization, focusFieldName }) => {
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

  // Every section starts collapsed, except the one holding the field Read More links to.
  const focusSectionId =
    focusFieldName == null
      ? undefined
      : sections.find(({ id }) => fieldsProvider.fieldNames(id).includes(focusFieldName))?.id;

  return (
    <PageContent className="gap-2 bg-theme-neutral-100">
      <WizardFormProvider fieldsProvider={fieldsProvider}>
        {sections.map(section => (
          <OrganisationDetailsSection
            key={section.id}
            section={section}
            values={values}
            defaultOpen={section.id === focusSectionId}
            focusFieldName={focusFieldName}
            onEdit={editSection}
          />
        ))}
      </WizardFormProvider>
    </PageContent>
  );
};

export default OrganizationDetailsTabContent;
