import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  iconClassName?: string;
  showText?: boolean;
};

export function BrandLogo({
  className,
  iconClassName,
  showText = true,
}: BrandLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Image
        src="/brand/photohub-icon.png"
        alt=""
        width={32}
        height={32}
        priority
        className={cn("h-8 w-8 rounded-md object-cover", iconClassName)}
      />
      {showText && <span className="font-bold">PhotoHub</span>}
    </span>
  );
}
