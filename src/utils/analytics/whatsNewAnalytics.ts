import { useMatches, useSearchParams } from "react-router-dom";

import {
  PAGE_CONTEXT_HOME,
  PAGE_CONTEXT_MEET_THE_TEAM_INDEX,
  PAGE_CONTEXT_NURSERIES_INDEX,
  PAGE_CONTEXT_NURSERY_EDIT,
  PAGE_CONTEXT_NURSERY_OVERVIEW,
  PAGE_CONTEXT_ORGANISATION_OVERVIEW,
  PAGE_CONTEXT_POLYGONS_INDEX,
  PAGE_CONTEXT_PROJECT_EDIT,
  PAGE_CONTEXT_PROJECT_NURSERIES_TAB,
  PAGE_CONTEXT_PROJECT_OVERVIEW,
  PAGE_CONTEXT_PROJECT_SITES_TAB,
  PAGE_CONTEXT_PROJECTS_INDEX,
  PAGE_CONTEXT_REPORT_EDIT,
  PAGE_CONTEXT_REPORT_OVERVIEW,
  PAGE_CONTEXT_REPORTS_INDEX,
  PAGE_CONTEXT_SITE_EDIT,
  PAGE_CONTEXT_SITE_OVERVIEW,
  PAGE_CONTEXT_SITES_INDEX,
  PAGE_CONTEXT_TEAM_MEMBERS_INDEX,
  PageContext
} from "@/utils/analytics/pageContext";
import { trackWhatsNewEvent } from "@/utils/ga4";

export type WhatsNewOpenMethod = "auto" | "navbar_button";
export type WhatsNewStepNavAction = "initial" | "next" | "back" | "jump";
export type WhatsNewCloseMethod = "x" | "skip" | "got_it";

/** Sent with the What's new events. The link click sends only the page context. */
export type WhatsNewEventContext = {
  totalSteps: number;
  pageContext: PageContext | undefined;
};

/** Keyed by route id, the route path in the Next format ("/site/[uuid]"). */
const ROUTE_PAGE_CONTEXTS: Partial<Record<string, PageContext>> = {
  "/home": PAGE_CONTEXT_HOME,
  "/my-projects": PAGE_CONTEXT_PROJECTS_INDEX,
  "/nursery": PAGE_CONTEXT_NURSERIES_INDEX,
  "/nursery/[uuid]": PAGE_CONTEXT_NURSERY_OVERVIEW,
  "/organization/[id]": PAGE_CONTEXT_ORGANISATION_OVERVIEW,
  "/polygon-review": PAGE_CONTEXT_POLYGONS_INDEX,
  "/project/[uuid]": PAGE_CONTEXT_PROJECT_OVERVIEW,
  "/reports": PAGE_CONTEXT_REPORTS_INDEX,
  "/reports/disturbance-report/[uuid]": PAGE_CONTEXT_REPORT_OVERVIEW,
  "/reports/financial-report/[uuid]": PAGE_CONTEXT_REPORT_OVERVIEW,
  "/reports/nursery-report/[uuid]": PAGE_CONTEXT_REPORT_OVERVIEW,
  "/reports/project-report/[uuid]": PAGE_CONTEXT_REPORT_OVERVIEW,
  "/reports/site-report/[uuid]": PAGE_CONTEXT_REPORT_OVERVIEW,
  "/reports/srp-report/[uuid]": PAGE_CONTEXT_REPORT_OVERVIEW,
  "/site": PAGE_CONTEXT_SITES_INDEX,
  "/site/[uuid]": PAGE_CONTEXT_SITE_OVERVIEW,
  "/site/[uuid]/polygon-review": PAGE_CONTEXT_SITE_OVERVIEW
};

/** Tabs that have their own page context, keyed by route id and then by the `tab` query param. */
const TAB_PAGE_CONTEXTS: Partial<Record<string, Partial<Record<string, PageContext>>>> = {
  "/organization/[id]": { team: PAGE_CONTEXT_MEET_THE_TEAM_INDEX },
  "/project/[uuid]": {
    nurseries: PAGE_CONTEXT_PROJECT_NURSERIES_TAB,
    sites: PAGE_CONTEXT_PROJECT_SITES_TAB,
    "team-members": PAGE_CONTEXT_TEAM_MEMBERS_INDEX
  }
};

const ENTITY_EDIT_ROUTE_ID = "/entity/[entityName]/edit/[uuid]";

const ENTITY_EDIT_PAGE_CONTEXTS: Partial<Record<string, PageContext>> = {
  nurseries: PAGE_CONTEXT_NURSERY_EDIT,
  projects: PAGE_CONTEXT_PROJECT_EDIT,
  sites: PAGE_CONTEXT_SITE_EDIT
};

const getEntityEditPageContext = (entityName: string): PageContext | undefined =>
  entityName.endsWith("-reports") ? PAGE_CONTEXT_REPORT_EDIT : ENTITY_EDIT_PAGE_CONTEXTS[entityName];

/** The page context of the page the modal is open on. */
export const useWhatsNewPageContext = (): PageContext | undefined => {
  const matches = useMatches();
  const [searchParams] = useSearchParams();
  const { id, params } = matches[matches.length - 1];

  if (id === ENTITY_EDIT_ROUTE_ID) return getEntityEditPageContext(params.entityName ?? "");
  return TAB_PAGE_CONTEXTS[id]?.[searchParams.get("tab") ?? ""] ?? ROUTE_PAGE_CONTEXTS[id];
};

const contextParams = ({ totalSteps, pageContext }: WhatsNewEventContext) => ({
  modal_total_steps: totalSteps,
  page_context: pageContext
});

export const trackWhatsNewModalOpened = ({
  openMethod,
  ...context
}: WhatsNewEventContext & { openMethod: WhatsNewOpenMethod }): void => {
  trackWhatsNewEvent("whats_new_modal_opened", { open_method: openMethod, ...contextParams(context) });
};

export const trackWhatsNewStepViewed = ({
  stepNumber,
  stepId,
  navAction,
  ...context
}: WhatsNewEventContext & { stepNumber: number; stepId: string; navAction: WhatsNewStepNavAction }): void => {
  trackWhatsNewEvent("whats_new_step_viewed", {
    modal_step_number: stepNumber,
    modal_step_id: stepId,
    modal_step_nav_action: navAction,
    ...contextParams(context)
  });
};

export const trackWhatsNewLinkClicked = ({
  stepId,
  linkUrl,
  linkLabel,
  pageContext
}: Pick<WhatsNewEventContext, "pageContext"> & { stepId: string; linkUrl: string; linkLabel: string }): void => {
  trackWhatsNewEvent("whats_new_link_clicked", {
    modal_step_id: stepId,
    link_url: linkUrl,
    link_label: linkLabel,
    page_context: pageContext
  });
};

export const trackWhatsNewModalClosed = ({
  closeMethod,
  lastStepViewed,
  ...context
}: WhatsNewEventContext & { closeMethod: WhatsNewCloseMethod; lastStepViewed: number }): void => {
  trackWhatsNewEvent("whats_new_modal_closed", {
    close_method: closeMethod,
    modal_last_step_viewed: lastStepViewed,
    completed: closeMethod === "got_it",
    ...contextParams(context)
  });
};
