import Link from "next/link";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  href?: string | null;
}

export function BrandMark({ size = "md", href = "/" }: BrandMarkProps) {
  const heightClasses = {
    sm: "h-10",
    md: "h-14 md:h-16",
    lg: "h-20",
  };

  const content = (
    <span className="inline-flex items-center transition-transform duration-200 hover:scale-[1.01]">
      <img
        src="/brand/aakhar-logo.svg"
        alt="आखर भोजपुरी"
        className={`aakhar-logo-svg ${heightClasses[size]} w-auto object-contain block`}
      />
    </span>
  );

  if (href === null) {
    return content;
  }

  return (
    <Link href={href} className="inline-flex items-center focus-visible:rounded">
      {content}
    </Link>
  );
}
