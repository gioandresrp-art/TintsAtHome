import Image from "next/image";

type BrandMarkProps = {
  variant?: "theme" | "dark" | "academy";
  priority?: boolean;
  decorative?: boolean;
};

export function BrandMark({ variant = "theme", priority = false, decorative = false }: BrandMarkProps) {
  const academy = variant === "academy";
  const sizes = academy ? "(max-width: 767px) 126px, 158px" : "(max-width: 767px) 92px, 168px";
  return (
    <span className={"brand-mark brand-mark--" + variant} role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : academy ? "Tints Academy" : "Tints At Home"}
      aria-hidden={decorative || undefined}>
      <Image className="brand-mark-base" src={academy ? "/logo/brand/tints-academy.webp" : "/logo/brand/tints-at-home-dark.webp"}
        alt="" width={academy ? 912 : 903} height={academy ? 314 : 274} sizes={sizes} priority={priority} />
      {variant === "theme" && <Image className="brand-mark-light" src="/logo/brand/tints-at-home-light.webp"
        alt="" width={903} height={274} sizes={sizes} />}
    </span>
  );
}
