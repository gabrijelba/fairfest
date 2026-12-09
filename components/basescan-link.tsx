import { FfVerifiedOnchain } from "@/components/icons";
import { cn } from "@/lib/utils";

export function BasescanLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium underline underline-offset-4",
        className,
      )}
    >
      <FfVerifiedOnchain size={20} className="shrink-0" aria-hidden />
      {children}
    </a>
  );
}
