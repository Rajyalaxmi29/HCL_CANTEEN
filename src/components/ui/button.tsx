import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "font-pop inline-flex select-none transition-all items-center justify-center whitespace-nowrap rounded-xl ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:border-b-2 active:scale-y-95 border-x-2 border-t-2 border-b-4 origin-bottom font-bold",
  {
    variants: {
      variant: {
        default: "bg-emerald-600 hover:bg-emerald-700 border-emerald-800 text-white",
        destructive:
          "bg-red-500 hover:bg-red-600 border-red-800 text-white",
        outline:
          "border-neutral-300 bg-white hover:bg-gray-50 text-neutral-900 dark:bg-neutral-800 dark:border-neutral-600 dark:text-neutral-100",
        secondary:
          "bg-neutral-700 hover:bg-neutral-600 border-neutral-900 text-white",
        ghost: "hover:bg-accent hover:text-accent-foreground border-transparent border-b-transparent active:border-b-transparent",
        link: "text-primary underline-offset-4 hover:underline border-0 active:scale-100",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-xl px-3 text-xs",
        lg: "h-12 rounded-xl px-8 text-base",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = "Button"

export { Button, buttonVariants }
