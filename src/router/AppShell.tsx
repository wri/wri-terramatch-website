import { ChakraProvider } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { Toast as WRIToast } from "@worldresources/wri-design-systems";
import { FC, PropsWithChildren, Suspense } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";

import Toast from "@/components/elements/Toast/Toast";
import CookieBanner from "@/components/extensive/CookieBanner/CookieBanner";
import ModalRoot from "@/components/extensive/Modal/ModalRoot";
import DashboardLayout from "@/components/generic/Layout/DashboardLayout";
import DesignSystemLocale from "@/context/designSystemLocale.provider";
import EntityScopeFromRouter from "@/context/EntityScopeFromRouter";
import FloatNotificationProvider from "@/context/floatNotification.provider";
import { LoadingProvider } from "@/context/loaderAdmin.provider";
import LocaleProvider from "@/context/locale.provider";
import ModalProvider from "@/context/modal.provider";
import { MonitoredDataProvider } from "@/context/monitoredData.provider";
import NavbarProvider from "@/context/navbar.provider";
import NotificationProvider from "@/context/notification.provider";
import RouteHistoryProvider from "@/context/routeHistory.provider";
import ToastProvider from "@/context/toast.provider";
import { system } from "@/lib/theme";
import DashboardAnalyticsWrapper from "@/pages/dashboard/DashboardAnalyticsWrapper";
import Layout from "@/redesignComponents/Layout/Layout";
import { LayoutShellProvider } from "@/redesignComponents/Layout/LayoutShell.provider";
import { WrappedReduxProvider } from "@/store/store";
import Bootstrap, { isPolygonReviewPath } from "@/utils/Bootstrap";
import setupYup from "@/yup.locale";

const DashboardStack = ({ children }: PropsWithChildren) => (
  <RouteHistoryProvider>
    <NavbarProvider>
      <ModalRoot />
      <Toast />
      <DashboardAnalyticsWrapper>
        <DashboardLayout>{children}</DashboardLayout>
      </DashboardAnalyticsWrapper>
    </NavbarProvider>
  </RouteHistoryProvider>
);

const AdminStack = ({ children }: PropsWithChildren) => (
  <LoadingProvider>
    <FloatNotificationProvider>
      <MonitoredDataProvider>
        <ModalRoot />
        <Toast />
        {children}
      </MonitoredDataProvider>
    </FloatNotificationProvider>
  </LoadingProvider>
);

const PDStack = ({ children }: PropsWithChildren) => (
  <RouteHistoryProvider>
    <FloatNotificationProvider>
      <NavbarProvider>
        <ModalRoot />
        <Toast />
        <Layout>
          {children}
          <CookieBanner />
        </Layout>
      </NavbarProvider>
    </FloatNotificationProvider>
  </RouteHistoryProvider>
);

const SiteRouteStack = ({ children, withMainLayout = true }: PropsWithChildren<{ withMainLayout?: boolean }>) => (
  <RouteHistoryProvider>
    <NavbarProvider>
      <ModalRoot />
      <Toast />
      {withMainLayout ? (
        <Layout>
          {children}
          <CookieBanner />
        </Layout>
      ) : (
        children
      )}
    </NavbarProvider>
  </RouteHistoryProvider>
);

const SiteStack = ({ children }: PropsWithChildren) => <SiteRouteStack>{children}</SiteRouteStack>;

// Polygon review owns its layout shell, so skip MainLayout here.
const PolygonReviewStack = ({ children }: PropsWithChildren) => (
  <SiteRouteStack withMainLayout={false}>{children}</SiteRouteStack>
);

const pickStack = (pathname: string) => {
  if (pathname.includes("/dashboard")) return DashboardStack;
  if (pathname.includes("/admin")) return AdminStack;
  if (isPolygonReviewPath(pathname)) return PolygonReviewStack;
  if (pathname.includes("/site")) return SiteStack;
  return PDStack;
};

/** Providers and layout shared by every route. Pages render in place of the `Outlet`. */
const AppShell: FC = () => {
  const t = useT();
  const { pathname } = useLocation();
  const Stack = pickStack(pathname);

  setupYup(t);

  return (
    <ChakraProvider value={system}>
      <DesignSystemLocale>
        <ToastProvider>
          <WRIToast />
          <WrappedReduxProvider>
            <LocaleProvider>
              <Bootstrap>
                <LayoutShellProvider>
                  <LoadingProvider>
                    <NotificationProvider>
                      <ModalProvider>
                        <EntityScopeFromRouter>
                          <Stack>
                            <Suspense fallback={null}>
                              <Outlet />
                            </Suspense>
                          </Stack>
                        </EntityScopeFromRouter>
                      </ModalProvider>
                    </NotificationProvider>
                  </LoadingProvider>
                </LayoutShellProvider>
              </Bootstrap>
            </LocaleProvider>
          </WrappedReduxProvider>
        </ToastProvider>
      </DesignSystemLocale>
      <ScrollRestoration />
    </ChakraProvider>
  );
};

export default AppShell;
