import React from "react";
import { PopButton, type PopButtonProps } from "./pop-button";

export interface PearlButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  color?: PopButtonProps["color"];
  size?: PopButtonProps["size"];
}

export const PearlButton: React.FC<PearlButtonProps> = ({
  label,
  className = "",
  color = "emerald",
  size = "default",
  children,
  ...props
}) => {
  return (
    <PopButton
      color={color}
      size={size}
      className={className}
      {...props}
    >
      {children ?? label}
    </PopButton>
  );
};
