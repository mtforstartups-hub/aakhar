import Link from "next/link";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  href?: string | null;
}

export function BrandMark({ size = "md", href = "/" }: BrandMarkProps) {
  const heightClasses = {
    sm: "h-9 md:h-10",
    md: "h-12 md:h-14",
    lg: "h-16 md:h-20",
  };

  const content = (
    <span className="inline-flex items-center rounded-md bg-[#FFFDF9] px-2.5 py-1.5 border border-transparent dark:border-border-strong transition-transform duration-200 hover:scale-[1.01]">
      <img
        src="/brand/aakhar-logo.png"
        alt="आखर भोजपुरी"
        className={`${heightClasses[size]} w-auto object-contain block`}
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
