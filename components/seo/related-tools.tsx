import { Link } from "@/i18n/navigation";

export interface RelatedTool {
  label: string;
  href: string;
  description: string;
}

interface RelatedToolsProps {
  title?: string;
  items: RelatedTool[];
  commercialNote?: string;
  commercialHref?: string;
  variant?: "dark" | "light";
}

export function RelatedTools({
  title = "Popular tools",
  items,
  commercialNote,
  commercialHref,
  variant = "dark",
}: RelatedToolsProps) {
  const isLight = variant === "light";

  return (
    <section
      className={
        isLight
          ? "border-t bg-muted/30 py-12 md:py-16"
          : "border-t border-white/10 bg-[#0a0c10] py-12 md:py-16"
      }
    >
      <div className="container px-4 md:px-6">
        <h2
          className={
            isLight
              ? "text-3xl font-bold tracking-normal md:text-4xl"
              : "text-3xl font-bold tracking-normal text-white md:text-4xl"
          }
        >
          {title}
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={
                isLight
                  ? "group rounded-lg border bg-card p-5 shadow-sm transition-colors hover:border-primary"
                  : "group rounded-lg border border-white/10 bg-white/[0.04] p-5 transition-colors hover:border-white/25 hover:bg-white/[0.08]"
              }
            >
              <span
                className={
                  isLight
                    ? "text-base font-semibold group-hover:text-primary"
                    : "text-base font-semibold text-white group-hover:text-primary"
                }
              >
                {item.label}
              </span>
              <span
                className={
                  isLight
                    ? "mt-2 block text-sm leading-6 text-muted-foreground"
                    : "mt-2 block text-sm leading-6 text-slate-400"
                }
              >
                {item.description}
              </span>
            </Link>
          ))}
        </div>
        {commercialNote ? (
          <p
            className={
              isLight
                ? "mt-6 text-sm leading-6 text-muted-foreground"
                : "mt-6 text-sm leading-6 text-slate-400"
            }
          >
            {commercialNote}{" "}
            <Link
              href={commercialHref ?? "/royalty-free-ai-music-generator"}
              className="font-semibold text-primary underline hover:no-underline"
            >
              Royalty-Free AI Music
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}
