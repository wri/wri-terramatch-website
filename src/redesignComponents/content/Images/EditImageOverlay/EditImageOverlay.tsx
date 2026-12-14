import { Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import { EditIcon } from "@/redesignComponents/foundations/Icons";

export interface EditImageOverlayProps {
  onEditClick: () => void;
}

/**
 * An "Edit" button that covers a round image while it's hovered or focused. The image's container must be
 * positioned and have the `group` class.
 */
const EditImageOverlay: FC<EditImageOverlayProps> = ({ onEditClick }) => {
  const t = useT();

  return (
    <Flex
      position="absolute"
      inset={0}
      alignItems="center"
      justifyContent="center"
      borderRadius="full"
      className="bg-theme-primary-900/80 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover:opacity-100"
    >
      <Button
        variant="borderless"
        typeVariant="dark"
        size="small"
        leftIcon={<EditIcon className="h-3 w-3" />}
        onClick={onEditClick}
      >
        {t("Edit")}
      </Button>
    </Flex>
  );
};

export default EditImageOverlay;
