import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type ThemeLogoAsset = string | { light: string; dark: string };

type ThemeLogoProps = {
  logo?: ThemeLogoAsset;
  alt: string;
  className?: string;
};

export function ThemeLogo({ logo, alt, className }: ThemeLogoProps) {
  if (!logo) {
    return null;
  }

  if (typeof logo === "string") {
    return <img src={logo} alt={alt} className={cn("object-contain", className)} loading="lazy" decoding="async" />;
  }

  const style = {
    backgroundImage: "var(--theme-logo-current)",
    ["--theme-logo-light" as string]: `url("${logo.light}")`,
    ["--theme-logo-dark" as string]: `url("${logo.dark}")`,
  } as CSSProperties;

  return (
    <span
      role="img"
      aria-label={alt}
      className={cn(
        "inline-block bg-contain bg-center bg-no-repeat [--theme-logo-current:var(--theme-logo-light)] dark:[--theme-logo-current:var(--theme-logo-dark)]",
        className,
      )}
      style={style}
    />
  );
}