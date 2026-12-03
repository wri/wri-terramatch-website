import { Flex, Text } from "@chakra-ui/react";
import DOMPurify from "isomorphic-dompurify";
import { FC, useCallback, useMemo } from "react";

import ModalConfirmation from "@/redesignComponents/containers/Modal/ModalConfirmation";

const BODY_LINK_CSS = {
  "& a": { fontWeight: "bold" }
};

export interface AnnouncementModalProps {
  open: boolean;
  title: string;
  lead: string;
  paragraphs: string[];
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  dontShowAgainLabel: string;
  onSkip: () => void;
  onPrimaryAction: () => void;
  onDontShowAgain: () => void;
}

const AnnouncementModal: FC<AnnouncementModalProps> = ({
  open,
  title,
  lead,
  paragraphs,
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  dontShowAgainLabel,
  onSkip,
  onPrimaryAction,
  onDontShowAgain
}) => {
  const sanitizedParagraphs = useMemo(
    () => paragraphs.map(paragraph => DOMPurify.sanitize(paragraph, { ADD_ATTR: ["target"] })),
    [paragraphs]
  );

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (!isOpen) onSkip();
    },
    [onSkip]
  );

  const handlePrimaryAction = useCallback(() => {
    window.open(primaryCtaHref, "_blank", "noopener,noreferrer");
    onPrimaryAction();
  }, [primaryCtaHref, onPrimaryAction]);

  return (
    <ModalConfirmation
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      size="large"
      contentLayout="custom"
      content={
        <Flex direction="column" gap={4} px={3} py={1}>
          <Text textStyle="600" color="primary.700">
            {lead}
          </Text>
          {sanitizedParagraphs.map(paragraph => (
            <Text
              key={paragraph}
              textStyle="400"
              color="neutral.900"
              css={BODY_LINK_CSS}
              dangerouslySetInnerHTML={{ __html: paragraph }}
            />
          ))}
        </Flex>
      }
      buttonsSecondary={[
        {
          id: "dont-show-again",
          variant: "borderless",
          className: "flex-1",
          children: dontShowAgainLabel,
          onClick: onDontShowAgain
        },
        { id: "skip", variant: "secondary", className: "flex-1", children: secondaryCtaLabel, onClick: onSkip },
        {
          id: "explore",
          variant: "primary",
          className: "flex-1",
          children: primaryCtaLabel,
          onClick: handlePrimaryAction
        }
      ]}
    />
  );
};

export default AnnouncementModal;
