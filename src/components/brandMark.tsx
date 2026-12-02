import Image from "next/image";

export function BrandMark({ priority = false }: { priority?: boolean }) {
  return (
    <span className="brand-mark">
      <Image src="/logo/tints-at-home-lockup.jpg" alt="Tints At Home" width={1080} height={1080}
        sizes="(max-width: 767px) 110px, 180px" priority={priority} />
    </span>
  );
}
