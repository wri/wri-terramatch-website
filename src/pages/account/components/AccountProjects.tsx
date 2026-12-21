import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import { ADMIN_BASENAME } from "@/admin/hooks/useAdminPathname";
import PageItem from "@/components/extensive/PageElements/PageItem/PageItem";
import { useProjectMetaIndex } from "@/connections/Entity";
import { useMyUser } from "@/connections/User";
import { ProjectMetaDto } from "@/generated/v3/entityService/entityServiceSchemas";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import ProjectCardDetails from "@/redesignComponents/containers/Cards/ProjectCard/ProjectCardDetails";
import { ChevronRightIcon } from "@/redesignComponents/foundations/Icons";
import { useRouter } from "@/router/useRouter";

// The largest page the API allows; users are on far fewer projects than this.
const PAGE_SIZE = 100;

const ProjectRow: FC<{ project: ProjectMetaDto; href: string }> = ({ project, href }) => {
  const t = useT();
  const router = useRouter();

  return (
    <Flex alignItems="center" justifyContent="space-between" gap={4}>
      <Flex direction="column" gap={1} minWidth={0}>
        <Text textStyle="500-bold" color="primary.900">
          {project.name ?? "-"}
        </Text>
        <ProjectCardDetails {...project} />
      </Flex>
      <Button
        variant="secondary"
        size="small"
        flexShrink={0}
        rightIcon={<ChevronRightIcon boxSize="0.625rem" />}
        onClick={() => void router.push(href)}
      >
        {t("View Project")}
      </Button>
    </Flex>
  );
};

const AccountProjects: FC = () => {
  const t = useT();
  const [, { isAdmin }] = useMyUser();
  const [, { data: projects }] = useProjectMetaIndex({ pageNumber: 1, pageSize: PAGE_SIZE });

  if (projects == null || projects.length === 0) return null;

  return (
    <PageItem title={t("Your Projects")}>
      <Flex direction="column" backgroundColor="neutral.100" padding={5} borderRadius={1} gap={4}>
        {projects.map(project => (
          <ProjectRow
            key={project.uuid}
            project={project}
            // Admins (including project managers) are redirected away from the PD project page.
            href={isAdmin ? `${ADMIN_BASENAME}/project/${project.uuid}/show` : `/project/${project.uuid}`}
          />
        ))}
      </Flex>
    </PageItem>
  );
};

export default AccountProjects;
