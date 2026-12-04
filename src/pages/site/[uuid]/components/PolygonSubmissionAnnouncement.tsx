import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import AnnouncementModal from "@/components/extensive/WelcomeTour/AnnouncementModal";
import { useDismissibleAnnouncement } from "@/components/extensive/WelcomeTour/useDismissibleAnnouncement";
import { polygonSubmissionTutorialsLink } from "@/constants/links";

const POLYGON_SUBMISSION_ANNOUNCEMENT_ID = "polygon_submission_announcement";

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
      t(
        `<a href="{polygonSubmissionTutorialsLink}" target="_blank" rel="noopener noreferrer">Visit our tutorials page</a> to learn how to make the most of the new experience.`,
        { polygonSubmissionTutorialsLink }
      ),
      t(
        `If you have any questions about your current polygon submission or have any bugs to report, please reach out to <a href="mailto:info@terramatch.org">info@terramatch.org</a>`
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
