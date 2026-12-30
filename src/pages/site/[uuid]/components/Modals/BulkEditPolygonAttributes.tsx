import { Box, Flex, List, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback } from "react";

import { useModalScrollFix } from "@/hooks/useModalScrollFix";
import ButtonGroup from "@/redesignComponents/actions/Buttons/ButtonGroup/ButtonGroup";
import Modal from "@/redesignComponents/containers/Modal/Modal";

const PARTIAL_LIST_LENGTH = 3;

export interface BulkEditPolygonAttributesProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  polygonNames: string[];
  totalCount: number;
  canConfirm: boolean;
  isSaving?: boolean;
  onConfirm?: () => void | Promise<void>;
}

const BulkEditPolygonAttributes: FC<BulkEditPolygonAttributesProps> = ({
  open,
  onOpenChange,
  polygonNames,
  totalCount,
  canConfirm,
  isSaving = false,
  onConfirm
}) => {
  const t = useT();
  useModalScrollFix(open);

  const isPartialList = totalCount > polygonNames.length;
  const visibleNames = isPartialList ? polygonNames.slice(0, PARTIAL_LIST_LENGTH) : polygonNames;

  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const handleConfirm = useCallback(async () => {
    if (onConfirm == null || !canConfirm) {
      onOpenChange(false);
      return;
    }

    await onConfirm();
  }, [canConfirm, onConfirm, onOpenChange]);

  return (
    <Modal
      modal={false}
      open={open}
      onClose={handleClose}
      size="medium"
      header={<b className="text-theme-neutral-800">{t("Edit Details")}</b>}
      content={
        <Box px={4}>
          <Text textStyle="500" color="neutral.900" mb={5}>
            {isPartialList ? (
              t("Are you sure you want to update the {count} selected polygons?", {
                count: totalCount.toLocaleString()
              })
            ) : (
              <>
                {t("Are you sure you want to")}
                <Text as="span" textStyle="500-bold" color="neutral.900" mx={1}>
                  {t("update")}
                </Text>
                {t("the following polygons?")}
              </>
            )}
          </Text>
          {visibleNames.length > 0 && (
            <Flex flexDirection="column" gap={4} bg="primary.100" py={4} px={6} rounded={4}>
              <List.Root as="ul" pl={4} spaceY={3} listStyleType="disc">
                {visibleNames.map((name, index) => (
                  <List.Item
                    key={`${name}-${index}`}
                    _marker={{
                      color: "neutral.900"
                    }}
                  >
                    <Text textStyle="500" color="neutral.900" as="span">
                      {name}
                    </Text>
                  </List.Item>
                ))}
              </List.Root>
              {isPartialList && (
                <Text textStyle="400" color="neutral.800">
                  {t("and {count} more polygons", { count: (totalCount - visibleNames.length).toLocaleString() })}
                </Text>
              )}
            </Flex>
          )}
        </Box>
      }
      footer={
        <ButtonGroup
          buttons={[
            {
              id: "cancel",
              variant: "secondary",
              children: t("Cancel"),
              disabled: isSaving,
              onClick: handleClose
            },
            {
              id: "confirm",
              children: t("Yes, update"),
              disabled: isSaving || !canConfirm,
              loading: isSaving,
              onClick: () => void handleConfirm()
            }
          ]}
        />
      }
    />
  );
};

export default BulkEditPolygonAttributes;
