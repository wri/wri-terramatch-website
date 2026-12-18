import { PAGE_CONTEXT_HOME } from "@/utils/analytics/pageContext";
import { trackWhatsNewEvent } from "@/utils/ga4";

export type WhatsNewOpenMethod = "auto" | "navbar_button";
export type WhatsNewStepNavAction = "initial" | "next" | "back" | "jump";
export type WhatsNewCloseMethod = "x" | "skip" | "got_it";

const HOME_PATHNAME = "/home";

const getWhatsNewPageContext = (pathname: string): string | undefined =>
  pathname === HOME_PATHNAME ? PAGE_CONTEXT_HOME : undefined;

export const trackWhatsNewModalOpened = ({
  openMethod,
  totalSteps,
  pathname
}: {
  openMethod: WhatsNewOpenMethod;
  totalSteps: number;
  pathname: string;
}): void => {
  trackWhatsNewEvent("whats_new_modal_opened", {
    open_method: openMethod,
    modal_total_steps: totalSteps,
    page_context: getWhatsNewPageContext(pathname)
  });
};

export const trackWhatsNewStepViewed = ({
  stepNumber,
  stepId,
  navAction,
  pathname
}: {
  stepNumber: number;
  stepId: string;
  navAction: WhatsNewStepNavAction;
  pathname: string;
}): void => {
  trackWhatsNewEvent("whats_new_step_viewed", {
    modal_step_number: stepNumber,
    modal_step_id: stepId,
    modal_step_nav_action: navAction,
    page_context: getWhatsNewPageContext(pathname)
  });
};

export const trackWhatsNewLinkClicked = ({
  stepId,
  linkUrl,
  linkLabel,
  pathname
}: {
  stepId: string;
  linkUrl: string;
  linkLabel: string;
  pathname: string;
}): void => {
  trackWhatsNewEvent("whats_new_link_clicked", {
    modal_step_id: stepId,
    link_url: linkUrl,
    link_label: linkLabel,
    page_context: getWhatsNewPageContext(pathname)
  });
};

export const trackWhatsNewModalClosed = ({
  closeMethod,
  lastStepViewed,
  pathname
}: {
  closeMethod: WhatsNewCloseMethod;
  lastStepViewed: number;
  pathname: string;
}): void => {
  trackWhatsNewEvent("whats_new_modal_closed", {
    close_method: closeMethod,
    modal_last_step_viewed: lastStepViewed,
    completed: closeMethod === "got_it",
    page_context: getWhatsNewPageContext(pathname)
  });
};
