import "src/styles/globals.css";

import { ChakraProvider } from "@chakra-ui/react";
import { tx } from "@transifex/native";
import { useT } from "@transifex/react";
import { Toast as WRIToast } from "@worldresources/wri-design-systems";
import { AppProps } from "next/app";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import { PropsWithChildren } from "react";

import Toast from "@/components/elements/Toast/Toast";
import CookieBanner from "@/components/extensive/CookieBanner/CookieBanner";
import ModalRoot from "@/components/extensive/Modal/ModalRoot";
import DashboardLayout from "@/components/generic/Layout/DashboardLayout";
import * as environment from "@/constants/environment";
import DesignSystemLocale from "@/context/designSystemLocale.provider";
import EntityScopeFromRouter from "@/context/EntityScopeFromRouter";
import FloatNotificationProvider from "@/context/floatNotification.provider";
import { LoadingProvider } from "@/context/loaderAdmin.provider";
import ModalProvider from "@/context/modal.provider";
import { MonitoredDataProvider } from "@/context/monitoredData.provider";
import NavbarProvider from "@/context/navbar.provider";
import NotificationProvider from "@/context/notification.provider";
import RouteHistoryProvider from "@/context/routeHistory.provider";
import ToastProvider from "@/context/toast.provider";
import { system } from "@/lib/theme";
import Layout from "@/redesignComponents/Layout/Layout";
import { LayoutShellProvider } from "@/redesignComponents/Layout/LayoutShell.provider";
import { WrappedReduxProvider } from "@/store/store";
import Bootstrap, { isPolygonReviewPath } from "@/utils/Bootstrap";
import setupYup from "@/yup.locale";

import DashboardAnalyticsWrapper from "./dashboard/DashboardAnalyticsWrapper";

if (typeof window !== "undefined") {
  // Make some things available to the browser console for easy debugging.
  (window as any).terramatch = { environment };
}

tx.init({
  token: process.env.NEXT_PUBLIC_TRANSIFEX_TOKEN
});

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

const _App = ({ Component, pageProps }: AppProps) => {
  const t = useT();
  const router = useRouter();
  const isAdmin = router.asPath.includes("/admin");
  const isOnDashboards = router.asPath.includes("/dashboard");
  const isOnPolygonReview = isPolygonReviewPath(router.asPath);
  const isOnSite = router.asPath.includes("/site");

  setupYup(t);

  return (
    <ChakraProvider value={system}>
      <DesignSystemLocale>
        <ToastProvider>
          <WRIToast />
          <WrappedReduxProvider>
            <Bootstrap>
              <LayoutShellProvider>
                <LoadingProvider>
                  <NotificationProvider>
                    <ModalProvider>
                      <EntityScopeFromRouter>
                        {isOnDashboards ? (
                          <DashboardStack>
                            <Component {...pageProps} />
                          </DashboardStack>
                        ) : isAdmin ? (
                          <AdminStack>
                            <Component {...pageProps} />
                          </AdminStack>
                        ) : isOnPolygonReview ? (
                          <PolygonReviewStack>
                            <Component {...pageProps} />
                          </PolygonReviewStack>
                        ) : isOnSite ? (
                          <SiteStack>
                            <Component {...pageProps} />
                          </SiteStack>
                        ) : (
                          <PDStack>
                            <Component {...pageProps} />
                          </PDStack>
                        )}
                      </EntityScopeFromRouter>
                    </ModalProvider>
                  </NotificationProvider>
                </LoadingProvider>
              </LayoutShellProvider>
            </Bootstrap>
          </WrappedReduxProvider>
        </ToastProvider>
      </DesignSystemLocale>
    </ChakraProvider>
  );
};

// Disable all server side pre-rendering.
export default dynamic(() => Promise.resolve(_App), {
  ssr: false
});
