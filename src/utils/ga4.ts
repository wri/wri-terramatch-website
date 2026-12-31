import { POLYGON_REVIEW_PATH } from "@/pages/polygon-review/utils/polygonReviewUrl";
import { PAGE_CONTEXT_POLYGONS_INDEX } from "@/utils/analytics/pageContext";
import { getAnalyticsUserRole } from "@/utils/analytics/userRole";

type PolygonEventName =
  | "polygon_drawn"
  | "polygon_shape_edited"
  | "polygon_attributes_edited"
  | "polygon_viewed"
  | "polygon_commented"
  | "polygon_validation_run"
  | "polygon_validation_error"
  | "polygon_overlap_fix_clicked"
  | "polygon_run_validation_clicked"
  | "polygon_downloaded"
  | "polygon_uploaded"
  | "polygon_upload_attempted"
  | "polygon_upload_succeeded"
  | "polygon_upload_failed"
  | "polygon_upload_error"
  | "polygon_reuploaded"
  | "polygon_submitted"
  | "polygon_image_edited"
  | "polygon_gallery_viewed"
  | "polygon_search_used"
  | "polygon_filter_applied"
  | "polygon_filter_cleared"
  | "first_pass_validation_passed"
  | "polygon_status_changed"
  | "polygon_information_required"
  | "bulk_action_completed"
  | "polygon_project_selected"
  | "polygon_deleted"
  | "polygon_issue_clicked"
  | "polygon_approval_warning_resolved";

export type FormSectionEventName = "section_started" | "section_completed" | "section_error_triggered";

export type MetricsCardEventName = "metrics_card_viewed" | "metrics_card_cta_clicked" | "metrics_card_tooltip_engaged";

export type MetricsCardEntityType =
  | "project"
  | "project-report"
  | "site-report"
  | "nursery-report"
  | "financial-report";

export type ReportEventName =
  | "report_opened"
  | "report_submitted"
  | "form_nav_clicked"
  | "review_page_viewed"
  | "feedback_banner_displayed"
  | "accordion_expanded"
  | "report_save_exited"
  | "report_reopened"
  | "report_approved"
  | "report_needs_more_info";

export type OnboardingCardEventName = "onboarding_card_viewed" | "onboarding_card_link_clicked";

export type ReportsIndexEventName =
  | "index_filter_applied"
  | "index_sort_applied"
  | "index_search_used"
  | "index_row_action_clicked"
  | "index_selection_changed"
  | "index_bulk_action_submitted"
  | "attention_count_displayed"
  | "add_disturbance_report_clicked";

export type SideNavigationEventName =
  | "side_nav_displayed"
  | "side_nav_toggled"
  | "side_nav_item_clicked"
  | "side_nav_tooltip_viewed";

export type BreadcrumbEventName = "breadcrumb_clicked";

export type WhatsNewEventName =
  | "whats_new_modal_opened"
  | "whats_new_step_viewed"
  | "whats_new_link_clicked"
  | "whats_new_modal_closed";

export type TasksEventName = "activity_center_opened" | "task_action_clicked";

export type Ga4EntityType = "project" | "site" | "nursery";

/** Every parameter key sent by any GA4 event. Keep this list alphabetical. */
const GA4_PARAM_KEYS = [
  "accordion_context",
  "accordion_label",
  "action_type",
  "active_filter_count",
  "attention_count",
  "breadcrumb_level",
  "card_type",
  "close_method",
  "cohort",
  "completed",
  "country_facet_used",
  "current_form_step_id",
  "current_section",
  "date_dimension",
  "destination",
  "download_scope",
  "eligible_count",
  "entity_id",
  "entity_type",
  "entry_point",
  "error_type",
  "file_format",
  "filter_action",
  "filter_field",
  "filter_type",
  "filter_value",
  "form_step_id",
  "form_type",
  "framework",
  "framework_facet_used",
  "from_status",
  "has_mixed_eligibility",
  "input_method",
  "is_active_item",
  "is_default_filter",
  "issue_count",
  "issue_type",
  "link_label",
  "link_url",
  "metric_label",
  "metric_name",
  "metric_scope",
  "modal_last_step_viewed",
  "modal_step_id",
  "modal_step_nav_action",
  "modal_step_number",
  "modal_total_steps",
  "nav_action",
  "nav_item",
  "nav_state",
  "open_method",
  "open_mode",
  "outcome",
  "page_context",
  "pending_count",
  "period_status",
  "polygon_count",
  "polygon_id",
  "polygon_source",
  "polygon_type",
  "previous_validation_result",
  "project_id",
  "result_count",
  "search_scope",
  "section_name",
  "sections_complete",
  "sections_with_feedback",
  "selected_count",
  "selection_count",
  "selection_method",
  "shape_edited",
  "sort_direction",
  "sort_field",
  "source",
  "status",
  "tab",
  "target_form_step_id",
  "target_section",
  "task_category",
  "task_id",
  "task_state",
  "to_status",
  "tooltip_trigger",
  "user_role",
  "validation_result",
  "visible_item_count",
  "visible_items",
  "warning_type"
] as const;

type Ga4ParamKey = (typeof GA4_PARAM_KEYS)[number];

type Ga4ParamValue = string | number | boolean;

export type Ga4EventParams = Partial<Record<Ga4ParamKey, Ga4ParamValue | null>>;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const toPolygonEntityType = (entityType?: string | null): string => {
  const normalized = entityType?.toLowerCase() ?? "";
  if (normalized.includes("project")) return "project";
  if (normalized.includes("site")) return "site";
  if (normalized.includes("nurser")) return "nursery";
  return normalized;
};

const toGa4Value = (value?: Ga4ParamValue | null): Ga4ParamValue | undefined =>
  value == null || value === "" ? undefined : value;

// GTM keeps every dataLayer key until a later push overwrites it, so each push sets every key.
// An undefined value clears the key, and GA4 then omits that parameter from the hit.
const pushToDataLayer = (eventName: string, params: Ga4EventParams): void => {
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push({
    event: eventName,
    ...Object.fromEntries(GA4_PARAM_KEYS.map(key => [key, toGa4Value(params[key])]))
  });
};

const trackGa4Event = (eventName: string, params: Ga4EventParams): void => {
  if (typeof window === "undefined") return;

  pushToDataLayer(eventName, params);
};

export const getPolygonAnalyticsContext = ({
  entityType,
  entityId
}: {
  entityType?: string | null;
  entityId?: string | null;
}) => ({
  entity_type: toPolygonEntityType(entityType),
  entity_id: entityId
});

export type Ga4FormType = "report" | "profile";

export type FormAnalyticsEntity = {
  uuid?: string | null;
  analyticsFrameworkKey?: string | null;
  frameworkKey?: string | null;
  cohort?: string | null;
};

export const getFormAnalyticsContext = (
  formType: Ga4FormType,
  entityId: string | null | undefined,
  entity?: FormAnalyticsEntity
) => {
  const current = entityId == null || entity?.uuid === entityId ? entity : undefined;
  return {
    form_type: formType,
    framework: current?.frameworkKey ?? current?.analyticsFrameworkKey ?? undefined,
    cohort: current?.cohort ?? undefined
  };
};

export const getFormSectionAnalyticsContext = ({
  entityType,
  entityId,
  sectionName,
  formStepId,
  errorType
}: {
  entityType: Ga4EntityType | MetricsCardEntityType;
  entityId?: string | null;
  sectionName: string;
  formStepId: string;
  errorType?: string | null;
}) => ({
  entity_type: entityType,
  entity_id: entityId,
  section_name: sectionName,
  form_step_id: formStepId,
  error_type: errorType
});

const getPolygonsIndexPageContext = (): string | undefined =>
  window.location.pathname === POLYGON_REVIEW_PATH ? PAGE_CONTEXT_POLYGONS_INDEX : undefined;

export const trackPolygonEvent = (eventName: PolygonEventName, { source, ...params }: Ga4EventParams): void => {
  if (typeof window === "undefined") return;

  pushToDataLayer(eventName, {
    page_context: getPolygonsIndexPageContext(),
    user_role: getAnalyticsUserRole(),
    ...params,
    polygon_source: source ?? params.polygon_source
  });
};

export const trackFormSectionEvent = (eventName: FormSectionEventName, params: Ga4EventParams): void => {
  trackGa4Event(eventName, params);
};

export const getMetricsCardAnalyticsContext = ({
  entityType,
  entityId,
  metricLabel
}: {
  entityType: MetricsCardEntityType;
  entityId?: string | null;
  metricLabel?: string | null;
}) => ({
  entity_type: entityType,
  entity_id: entityId,
  metric_label: metricLabel
});

export const trackMetricsCardEvent = (eventName: MetricsCardEventName, params: Ga4EventParams): void => {
  trackGa4Event(eventName, params);
};

export const trackReportEvent = (eventName: ReportEventName, params: Ga4EventParams): void => {
  trackGa4Event(eventName, params);
};

export const trackOnboardingCardEvent = (eventName: OnboardingCardEventName, params: Ga4EventParams): void => {
  trackGa4Event(eventName, params);
};

export const trackReportsIndexEvent = (eventName: ReportsIndexEventName, params: Ga4EventParams): void => {
  trackGa4Event(eventName, { user_role: getAnalyticsUserRole(), ...params });
};

export const trackTasksEvent = (eventName: TasksEventName, params: Ga4EventParams): void => {
  trackGa4Event(eventName, { user_role: getAnalyticsUserRole(), ...params });
};

export const trackSideNavigationEvent = (eventName: SideNavigationEventName, params: Ga4EventParams): void => {
  trackGa4Event(eventName, params);
};

export const trackBreadcrumbEvent = (eventName: BreadcrumbEventName, params: Ga4EventParams): void => {
  trackGa4Event(eventName, params);
};

export const trackWhatsNewEvent = (eventName: WhatsNewEventName, params: Ga4EventParams): void => {
  trackGa4Event(eventName, params);
};

export type PolygonIssueEventName = "polygon_issue_clicked";

// Uses trackGa4Event (not trackPolygonEvent) so the `source` param keeps its name instead of being renamed to polygon_source.
export const trackPolygonIssueEvent = (eventName: PolygonIssueEventName, params: Ga4EventParams): void => {
  if (typeof window === "undefined") return;

  trackGa4Event(eventName, {
    page_context: getPolygonsIndexPageContext(),
    user_role: getAnalyticsUserRole(),
    ...params
  });
};
