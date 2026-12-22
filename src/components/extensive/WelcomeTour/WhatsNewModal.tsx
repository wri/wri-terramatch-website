import { Flex, Link, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { guideAddTreeSpecies } from "@/constants/links";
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

const useWhatsNewUpdates = (): WhatsNewUpdate[] => {
  const t = useT();
  return useMemo(
    () => [
      {
        id: "reports",
        media: "/images/whats-new/reports.mp4",
        title: t("All your reports in one place"),
        description: t(
          "Navigate to your Progress, additional and financial reports in dedicated tabs on the Reports Index page. Reports are grouped by reporting period, with due dates and status badges so you can see what needs attention."
        )
      },
      {
        id: "account_organisation",
        media: "/images/whats-new/account-organisation.mp4",
        title: t("Your account and organisation at a glance"),
        description: t(
          "You can now update your account details and review your organization and project affiliations on a single page. The “My Organization” page also gives you a one-click overview of your organization's details, Key Indicators & Insights for your projects, and your Organization Financials."
        )
      },
      {
        id: "in_project_experience",
        media: "/images/whats-new/in-project.mp4",
        title: t("A new in-project experience"),
        description: t(
          "You can now see all your projects in one place, each with its status, planting status and progress. Within a project, use the Reports, Sites and Nurseries tabs to open any report, site or nursery profile without leaving the project."
        )
      },
      {
        id: "report_tools",
        media: "/images/whats-new/report-tools.mp4",
        title: t("Easy ways to work through your reports"),
        description: t(
          "Use filters and the “Needs Action” button to quickly find what needs your attention. Then use the new “Add Tree Species” button on your Reports page to download a CSV, fill it in, and bulk upload tree species data to multiple reports."
        ),
        link: { label: t("Learn more"), analyticsLabel: "learn_more", href: guideAddTreeSpecies }
      }
    ],
    [t]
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
              className="border-theme-neutral-300 max-h-full max-w-full rounded-lg border"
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
                    pageContext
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
