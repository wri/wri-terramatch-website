import { Box } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import { useMyUser } from "@/connections/User";
import CommentInput from "@/redesignComponents/content/Message/CommentInput";
import SimpleDivider from "@/redesignComponents/miscellaneous/Dividers/SimpleDivider";

import { formatCommentAuthorName } from "../../../utils/polygonStatusChangeComment";

type ApprovalCommentBoxProps = {
  comment: string;
  onCommentChange: (comment: string) => void;
};

const ApprovalCommentBox: FC<ApprovalCommentBoxProps> = ({ comment, onCommentChange }) => {
  const t = useT();
  const [, { user }] = useMyUser();

  return (
    <Box bg="neutral.200" mb={-0.5}>
      <SimpleDivider />
      <CommentInput
        label={t("Comment")}
        showOptionalLabel={true}
        caption={t("Add a comment about this approval.")}
        name={formatCommentAuthorName(user?.firstName, user?.lastName)}
        placeholder={t("Write a message...")}
        value={comment}
        onValueChange={onCommentChange}
        showSendIcon={false}
        showAttachFileIcon={false}
        className="px-4 pt-2 pb-4"
      />
    </Box>
  );
};

export default ApprovalCommentBox;
