import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import AnnouncementModal from "@/components/extensive/WelcomeTour/AnnouncementModal";
import { useDismissibleAnnouncement } from "@/components/extensive/WelcomeTour/useDismissibleAnnouncement";
import { polygonSubmissionTutorialsLink } from "@/constants/links";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";

const POLYGON_SUBMISSION_ANNOUNCEMENT_ID = "polygon_submission_announcement";

const SUPPORT_EMAIL = "info@terramatch.org";

const INLINE_BUTTON_CLASS = "!h-auto !px-1 !py-0 align-baseline";

const openTutorials = () => window.open(polygonSubmissionTutorialsLink, "_blank", "noopener,noreferrer");

const openSupportEmail = () => {
  window.location.href = `mailto:${SUPPORT_EMAIL}`;
};

const PolygonSubmissionAnnouncement: FC = () => {
  const t = useT();
  const { isOpen, dismissForSession, dismissPermanently } = useDismissibleAnnouncement({
    announcementId: POLYGON_SUBMISSION_ANNOUNCEMENT_ID
  });

  const paragraphs = useMemo(
    () => [
      t(
        "You can now view and edit polygon attributes in a dedicated table, filter and search your polygon list, submit and run validations in bulk, and much more."
      ),
      t("{tutorialsLink} to learn how to make the most of the new experience.", {
        tutorialsLink: (
          <Button variant="borderless" className={INLINE_BUTTON_CLASS} onClick={openTutorials}>
            {t("Visit our tutorials page")}
          </Button>
        )
      }),
      t(
        "If you have any questions about your current polygon submission or have any bugs to report, please reach out to {emailLink}",
        {
          emailLink: (
            <Button variant="borderless" className={INLINE_BUTTON_CLASS} onClick={openSupportEmail}>
              {SUPPORT_EMAIL}
            </Button>
          )
        }
      )
    ],
    [t]
  );

  return (
    <AnnouncementModal
      open={isOpen}
      title={t("A new experience is here")}
      lead={t("We have redesigned the polygon submission interface to give you more tools to manage your data.")}
      paragraphs={paragraphs}
      primaryCtaLabel={t("Explore tutorials")}
      primaryCtaHref={polygonSubmissionTutorialsLink}
      secondaryCtaLabel={t("Skip for now")}
      dontShowAgainLabel={t("Don't show this again")}
      onSkip={dismissForSession}
      onPrimaryAction={dismissForSession}
      onDontShowAgain={dismissPermanently}
    />
  );
};

export default PolygonSubmissionAnnouncement;
