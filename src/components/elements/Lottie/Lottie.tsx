import type { LottieComponentProps } from "lottie-react";
import { FC, lazy, Suspense } from "react";

// lottie-web is large (~500 kB), so it's loaded on first use instead of with the app; nothing renders until then.
const LottiePlayer = lazy(() => import("lottie-react"));

const Lottie: FC<LottieComponentProps> = props => (
  <Suspense fallback={null}>
    <LottiePlayer {...props} />
  </Suspense>
);

export default Lottie;
