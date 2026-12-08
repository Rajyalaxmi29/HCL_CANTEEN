"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const liquidbuttonVariants = cva(
  "liquid-glass-control-button relative inline-flex items-center justify-center overflow-hidden rounded-full text-sm font-medium outline-none transition-[transform,box-shadow,filter] focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "",
      },
      size: {
        default: "h-9 px-4 py-2",
        icon: "size-16",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface LiquidButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof liquidbuttonVariants> {
  asChild?: boolean;
}

const LiquidButton = React.forwardRef<HTMLButtonElement, LiquidButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    const Component = asChild ? Slot : "button";

    return (
      <Component
        ref={ref}
        data-slot="liquid-glass-button"
        className={cn(liquidbuttonVariants({ variant, size, className }))}
        {...props}
      >
        <span className="liquid-glass-control-button__highlight" aria-hidden="true" />
        <span className="liquid-glass-control-button__content">{children}</span>
      </Component>
    );
  },
);

LiquidButton.displayName = "LiquidButton";

export { LiquidButton, liquidbuttonVariants };
