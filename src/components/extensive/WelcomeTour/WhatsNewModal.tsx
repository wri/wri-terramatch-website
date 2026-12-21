import { Flex, Link, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { guideNavigation, guideNavigationFr } from "@/constants/links";
import { useLocale } from "@/context/locale.provider";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import Modal from "@/redesignComponents/containers/Modal/Modal";
import { NewTabIcon } from "@/redesignComponents/foundations/Icons";
import CarouselNavigation, {
  CarouselNavigationAction
} from "@/redesignComponents/navigation/CarouselNavigation/CarouselNavigation";
import {
  trackWhatsNewLinkClicked,
  trackWhatsNewModalClosed,
  trackWhatsNewModalOpened,
  trackWhatsNewStepViewed,
  useWhatsNewPageContext,
  WhatsNewCloseMethod,
  WhatsNewEventContext,
  WhatsNewOpenMethod
} from "@/utils/analytics/whatsNewAnalytics";

const MODAL_HEIGHT = "min(45rem, 80vh)";

const VIDEO_CONTAINER_CSS = {
  containerType: "size",
  "@container (max-height: 7.5rem)": { "& > video": { display: "none" } }
};

type WhatsNewUpdate = {
  id: string;
  media: string;
  title: string;
  description: string;
  link?: { label: string; analyticsLabel: string; href: string };
};

const GUIDE_NAVIGATION_BY_LOCALE: Record<string, string> = {
  "fr-FR": guideNavigationFr
};

const useWhatsNewUpdates = (): WhatsNewUpdate[] => {
  const t = useT();
  const { locale } = useLocale();
  const guideNavigationHref = GUIDE_NAVIGATION_BY_LOCALE[locale] ?? guideNavigation;
  return useMemo(
    () => [
      {
        id: "side_navigation",
        media: "/images/whats-new/side-navigation.mp4",
        title: t("A clear side navigation"),
        description: t(
          "Open the panel with the arrow at the top of the left-hand menu to see every section by name: Dashboard, Organizations, Projects, Sites, Nurseries and Reports."
        )
      },
      {
        id: "progress_reports",
        media: "/images/whats-new/progress-reports.mp4",
        title: t("Progress reports are now easier to find"),
        description: t(
          "Progress Report is now the first tab on the Reports page. Reports are grouped by reporting period, with status badges showing what is overdue or needs your attention, so you can find and finish them faster."
        )
      },
      {
        id: "additional_reports",
        media: "/images/whats-new/additional-reports.mp4",
        title: t("A dedicated tab for additional reports"),
        description: t(
          "Financial reports and disturbance reports for TerraFund projects, and SRP reports for PPC projects, now live in a dedicated Additional Reports tab on the Reports page. Open the tab to see them grouped by report type, with due dates and status badges so you can spot what needs your attention."
        )
      },
      {
        id: "project_tabs",
        media: "/images/whats-new/project-page.mp4",
        title: t("A new in-project experience"),
        description: t(
          "Your project profile now includes Sites and Nurseries tabs (PPC projects do not have a Nurseries tab), so you can open any site or nursery profile without leaving the project. Each profile has its own Reports tab, where you'll find that site's or nursery's reports."
        )
      },
      {
        id: "report_filters",
        media: "/images/whats-new/filters.mp4",
        title: t("Apply filters to find what you need easily"),
        description: t(
          "You can use the filters to narrow reports by type, status or reporting period, so you can quickly find what you need."
        ),
        link: { label: t("Learn more"), analyticsLabel: "learn_more", href: guideNavigationHref }
      },
      {
        id: "organisation_overview",
        media: "/images/whats-new/organization-page.mp4",
        title: t("Get a full Organisation overview in one click"),
        description: t(
          "With one click, you can now see a full overview of your organization information, including organization details and team members. You can also view Key Indicators & Insights across all your projects, as well as your Organization Financials."
        )
      },
      {
        id: "my_projects",
        media: "/images/whats-new/my-projects.mp4",
        title: t("Get a simplified Project page"),
        description: t(
          "You can now easily see all your projects in one place. Each one shows its status, planting status, and key information and progress, with quick links to the key tabs inside each project."
        )
      }
    ],
    [t, guideNavigationHref]
  );
};

interface WhatsNewModalProps {
  openMethod: WhatsNewOpenMethod;
  onSkip: () => void;
  onFinish: () => void;
}

const WhatsNewModal: FC<WhatsNewModalProps> = ({ openMethod, onSkip, onFinish }) => {
  const t = useT();
  const updates = useWhatsNewUpdates();
  const [current, setCurrent] = useState(0);
  const pageContext = useWhatsNewPageContext();
  const eventContext = useMemo<WhatsNewEventContext>(
    () => ({ totalSteps: updates.length, pageContext }),
    [updates.length, pageContext]
  );
  const { id, media, title, description, link } = updates[current];
  const isLast = current === updates.length - 1;
  const contentRef = useRef<HTMLDivElement>(null);
  const getInitialFocusEl = useCallback(() => contentRef.current, []);
  const openedTrackedRef = useRef(false);

  useEffect(() => {
    if (openedTrackedRef.current) return;
    openedTrackedRef.current = true;

    trackWhatsNewModalOpened({ openMethod, ...eventContext });
    trackWhatsNewStepViewed({ stepNumber: 1, stepId: updates[0].id, navAction: "initial", ...eventContext });
  }, [eventContext, openMethod, updates]);

  const handleStepChange = useCallback(
    (index: number, navAction: CarouselNavigationAction) => {
      if (index === current) return;

      setCurrent(index);
      trackWhatsNewStepViewed({ stepNumber: index + 1, stepId: updates[index].id, navAction, ...eventContext });
    },
    [current, eventContext, updates]
  );

  const closeWith = useCallback(
    (closeMethod: WhatsNewCloseMethod, onClose: () => void) => () => {
      trackWhatsNewModalClosed({ closeMethod, lastStepViewed: current + 1, ...eventContext });
      onClose();
    },
    [current, eventContext]
  );

  return (
    <Modal
      open
      onClose={closeWith("x", onSkip)}
      initialFocusEl={getInitialFocusEl}
      width="40rem"
      height={MODAL_HEIGHT}
      contentPadding={false}
      header={
        <Text textStyle="400-bold" color="neutral.800">
          {t("What’s new in TerraMatch")}
        </Text>
      }
      content={
        <Flex
          ref={contentRef}
          tabIndex={-1}
          direction="column"
          gap={5}
          h="full"
          px={6}
          py={5}
          bg="primary.100"
          className="outline-none"
        >
          <Flex flex={1} minH={0} align="center" justify="center" css={VIDEO_CONTAINER_CSS}>
            <video
              key={media}
              src={media}
              aria-label={title}
              className="max-h-full max-w-full rounded-lg border border-theme-neutral-300"
              autoPlay
              loop
              muted
              playsInline
            />
          </Flex>
          <Flex direction="column" align="flex-start" gap={2} minH="8.5rem" flexShrink={0}>
            <Text as="h2" textStyle="700-bold" color="neutral.800">
              {title}
            </Text>
            <Text textStyle="400" color="neutral.700">
              {description}
            </Text>
            {link != null ? (
              <Link
                href={link.href}
                onClick={() =>
                  trackWhatsNewLinkClicked({
                    stepId: id,
                    linkUrl: link.href,
                    linkLabel: link.analyticsLabel,
                    ...eventContext
                  })
                }
                target="_blank"
                rel="noopener noreferrer"
                color="primary.700"
                textDecoration="underline"
                gap={1}
              >
                <Text as="span" textStyle="500-bold">
                  {link.label}
                </Text>
                <NewTabIcon boxSize={4} />
              </Link>
            ) : null}
          </Flex>
        </Flex>
      }
      footer={
        <Flex direction="column" w="full">
          <Flex justify="center" py={4}>
            <CarouselNavigation total={updates.length} current={current} onChange={handleStepChange} />
          </Flex>
          <Flex justify="flex-end" px={6} py={3}>
            {isLast ? (
              <Button onClick={closeWith("got_it", onFinish)}>{t("Got it")}</Button>
            ) : (
              <Button variant="secondary" onClick={closeWith("skip", onSkip)}>
                {t("Skip")}
              </Button>
            )}
          </Flex>
        </Flex>
      }
    />
  );
};

export default WhatsNewModal;
