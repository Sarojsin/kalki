import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

export interface Crumb {
  name: string;
  /** Locale-relative path, e.g. "/category/spices-masala". */
  href?: string;
}

/**
 * Visible breadcrumb trail (Home > Category > Product).
 *
 * Rendered as a real <nav>/<ol> of links so crawlers can follow it and users
 * get a way back up the tree. Keep the JSON-LD BreadcrumbList in sync with the
 * same items - this component only covers the visible half.
 */
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-gray-600">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.name}-${index}`} className="flex items-center gap-1">
              {index > 0 && (
                <ChevronRight className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
              )}
              {last || !item.href ? (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "font-medium text-gray-900" : undefined}
                >
                  {item.name}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="inline-flex min-h-10 items-center hover:text-gray-900 hover:underline"
                >
                  {item.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
