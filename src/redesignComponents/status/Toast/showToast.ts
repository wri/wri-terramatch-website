import { showToast as showDesignSystemToast, type ToastProps } from "@worldresources/wri-design-systems";

export const showToast = (props: ToastProps) => showDesignSystemToast({ width: "auto", ...props });
