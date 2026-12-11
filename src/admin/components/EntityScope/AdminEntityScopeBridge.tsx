import { FC, PropsWithChildren, useMemo } from "react";

import { useAdminPathname } from "@/admin/hooks/useAdminPathname";
import { EntityScopeProvider } from "@/context/entityScope.provider";
import { resolveEntityScopeFromAdminLocation } from "@/context/entityScope.resolve";

const AdminEntityScopeBridge: FC<PropsWithChildren> = ({ children }) => {
  const pathname = useAdminPathname();
  const scope = useMemo(() => resolveEntityScopeFromAdminLocation(pathname), [pathname]);

  if (scope == null) {
    return <>{children}</>;
  }

  return (
    <EntityScopeProvider entityName={scope.entityName} entityUuid={scope.entityUuid}>
      {children}
    </EntityScopeProvider>
  );
};

export default AdminEntityScopeBridge;
