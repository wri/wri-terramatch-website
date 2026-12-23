import cn from "classnames";
import { unescape } from "lodash";
import { type JSX, ForwardedRef, forwardRef, HTMLProps, LegacyRef, ReactElement, ReactNode } from "react";

import { TextVariants } from "@/types/common";
import { sanitizeHtml } from "@/utils/sanitizeHtml";

export type TextProps<T = HTMLDivElement> = HTMLProps<T> & {
  as?: React.ElementType;
  className?: string;
  variant: TextVariants;
  children?: ReactNode;
  containHtml?: boolean;
  capitalize?: boolean;
};

function Text<T>(props: TextProps<T>, ref: ForwardedRef<T>): JSX.Element {
  const { as: As, className, children, variant, capitalize, containHtml, ...rest } = props;

  const Component = As ?? "div";

  if (containHtml) {
    const __html = typeof children === "string" ? sanitizeHtml(children.replace(/\n/g, "<br/>")) : children;
    return (
      <Component
        {...rest}
        ref={ref}
        data-testid="txt"
        className={cn(className, variant, { "with-inner-html": containHtml }, { capitalize })}
        dangerouslySetInnerHTML={{ __html }}
      />
    );
  }

  return (
    <Component {...rest} ref={ref} data-testid="txt" className={cn(className, variant, { capitalize })}>
      {typeof children === "string" ? unescape(children) : children}
    </Component>
  );
}

export default forwardRef(Text) as <T>(p: TextProps<T> & { ref?: LegacyRef<T> }) => ReactElement;
