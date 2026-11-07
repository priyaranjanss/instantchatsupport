import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[88px] w-full rounded-md border border-input bg-white px-3 py-2 text-sm leading-6 text-foreground transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export { Textarea };
