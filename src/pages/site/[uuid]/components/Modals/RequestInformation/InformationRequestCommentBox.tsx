import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import { useMyUser } from "@/connections/User";
import CommentInput from "@/redesignComponents/content/Message/CommentInput";
import SimpleDivider from "@/redesignComponents/miscellaneous/Dividers/SimpleDivider";

import { formatCommentAuthorName } from "../../../utils/polygonStatusChangeComment";

type InformationRequestCommentBoxProps = {
  comment: string;
  onCommentChange: (comment: string) => void;
};

const InformationRequestCommentBox: FC<InformationRequestCommentBoxProps> = ({ comment, onCommentChange }) => {
  const t = useT();
  const [, { user }] = useMyUser();

  return (
    <Box bg="warning.100">
      <SimpleDivider backgroundColor="warning.300" />
      <Box px={4} pt={2} pb={4}>
        <Flex alignItems="center" gap={0.5}>
          <Text textStyle="400-bold" color="primary.900">
            {t("Comment")}
          </Text>
          <Text as="span" textStyle="400-bold" color="error.500">
            *
          </Text>
        </Flex>
        <Text textStyle="400" color="neutral.900" mb={2}>
          {t("Add a comment about the information required.")}
        </Text>
        <CommentInput
          name={formatCommentAuthorName(user?.firstName, user?.lastName)}
          placeholder={t("Describe what needs to be updated or clarified...")}
          value={comment}
          onValueChange={onCommentChange}
          showSendIcon={false}
          showAttachFileIcon={false}
        />
      </Box>
    </Box>
  );
};

export default InformationRequestCommentBox;
