import Link from "next/link";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  href?: string | null;
}

export function BrandMark({ size = "md", href = "/" }: BrandMarkProps) {
  const sizeClasses = {
    sm: "h-20 w-20",
    md: "h-32 w-32 md:h-36 md:w-36",
    lg: "h-44 w-44",
  };

  const content = (
    <span
      className={`aakhar-emblem-wrap inline-flex items-center justify-center aspect-square shrink-0 rounded-xl border border-transparent p-1 transition-[transform,background-color,border-color,box-shadow] duration-200 hover:scale-[1.02] ${sizeClasses[size]}`}
    >
      <img
        src="/brand/aakhar-emblem.svg"
        alt="आखर भोजपुरी"
        width={150}
        height={150}
        className="h-full w-full aspect-square object-contain block"
      />
    </span>
  );

  if (href === null) {
    return content;
  }

  return (
    <Link
      href={href}
      className="inline-flex items-center focus-visible:rounded-xl"
    >
      {content}
    </Link>
  );
}
