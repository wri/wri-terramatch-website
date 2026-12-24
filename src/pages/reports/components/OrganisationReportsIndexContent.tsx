import { useT } from "@transifex/react";
import { FC } from "react";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import PageHeader from "@/redesignComponents/content/headers/PageHeaders/PageHeader";
import { ReportsIcon } from "@/redesignComponents/foundations/Icons";
import ToolbarObject from "@/redesignComponents/navigation/Toolbar/ToolbarObject";
import { useRouter } from "@/router/useRouter";

import { useFinancialReportsData } from "../useAdditionalReportsData";
import AdditionalReportsContent from "./AdditionalReportsContent";

type OrganisationReportsIndexContentProps = {
  organisationUuid: string;
  organisationName: string | null;
};

/**
 * The reports index for an organisation member who is not on any project: they can only reach the
 * organisation's financial reports.
 */
const OrganisationReportsIndexContent: FC<OrganisationReportsIndexContentProps> = ({
  organisationUuid,
  organisationName
}) => {
  const t = useT();
  const router = useRouter();
  const { sections, loading, error } = useFinancialReportsData(organisationUuid, organisationName);

  return (
    <>
      <ToolbarObject
        className="sticky top-0 z-20 !px-6"
        breadcrumbs={{
          linkRouter: router,
          links: [{ icon: <ReportsIcon />, label: t("Reports"), link: "#" }]
        }}
      />
      <PageHeader className="!bg-theme-neutral-100 !px-6" title={t("Reports")} />
      <PageContent className="h-auto flex-1 px-2 pt-0 pb-8">
        <AdditionalReportsContent
          sections={sections}
          loading={loading}
          error={error}
          indexHref={router.asPath}
          showGroupHeaders={false}
        />
      </PageContent>
    </>
  );
};

export default OrganisationReportsIndexContent;
