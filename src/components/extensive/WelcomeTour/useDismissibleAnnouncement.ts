import { useCallback, useEffect, useState } from "react";

import { useMyUser } from "@/connections/User";

const ANNOUNCEMENT_SKIPPED_KEY = "WRI_TOUR_SKIPPED";
const ANNOUNCEMENT_COMPLETED_KEY = "WRI_TOUR_COMPLETED";

type UseDismissibleAnnouncementOptions = {
  announcementId: string;
  enabled?: boolean;
};

export const useDismissibleAnnouncement = ({ announcementId, enabled = true }: UseDismissibleAnnouncementOptions) => {
  const [isOpen, setIsOpen] = useState(false);
  const [, { user }] = useMyUser();
  const userId = user?.uuid;

  const completedStorageKey = `${announcementId}_${ANNOUNCEMENT_COMPLETED_KEY}_${userId}`;
  const skippedStorageKey = `${announcementId}_${ANNOUNCEMENT_SKIPPED_KEY}`;

  useEffect(() => {
    if (!enabled || userId == null || userId === "") {
      setIsOpen(false);
      return;
    }

    const isSkipped = sessionStorage.getItem(skippedStorageKey) === "true";
    const isCompleted = localStorage.getItem(completedStorageKey) === "true";
    setIsOpen(!isSkipped && !isCompleted);
  }, [completedStorageKey, enabled, skippedStorageKey, userId]);

  const dismissForSession = useCallback(() => {
    sessionStorage.setItem(skippedStorageKey, "true");
    setIsOpen(false);
  }, [skippedStorageKey]);

  const dismissPermanently = useCallback(() => {
    localStorage.setItem(completedStorageKey, "true");
    setIsOpen(false);
  }, [completedStorageKey]);

  return { isOpen, dismissForSession, dismissPermanently };
};
