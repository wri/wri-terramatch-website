import { Flex } from "@chakra-ui/react";
import { FC } from "react";

import BaseImage from "@/redesignComponents/content/Images/Image";
import { PhotosIcon } from "@/redesignComponents/foundations/Icons";

export interface ProjectCardImageProps {
  imageUrl?: string | null;
  alt: string;
}

const ProjectCardImage: FC<ProjectCardImageProps> = ({ imageUrl, alt }) =>
  imageUrl == null ? (
    <Flex
      boxSize="5rem"
      flexShrink={0}
      alignItems="center"
      justifyContent="center"
      borderRadius="full"
      bg="neutral.200"
    >
      <PhotosIcon boxSize="1rem" color="neutral.500" />
    </Flex>
  ) : (
    <BaseImage
      src={imageUrl}
      alt={alt}
      size="5rem"
      borderRadius="rounded-full"
      className="shrink-0"
      hideNotAvailableText
    />
  );

export default ProjectCardImage;
