import { ChevronDown } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import { faqJsonLd } from "@/lib/seo";

export interface FaqItem {
  q: string;
  a: string;
}

/**
 * Collapsible FAQ for high-intent local queries.
 *
 * Uses native <details> so the answers stay in the server-rendered HTML (Google
 * reads them) and no JavaScript is shipped for a purely static interaction.
 * The FAQPage JSON-LD mirrors exactly the visible items - mismatched markup is
 * what gets rich results penalised.
 */
export default function FaqSection({
  title,
  items,
}: {
  title: string;
  items: FaqItem[];
}) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="faq-heading">
      <JsonLd data={faqJsonLd(items)} />
      <h2
        id="faq-heading"
        className="mb-4 text-lg font-bold text-gray-900"
      >
        {title}
      </h2>
      <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
        {items.map((item) => (
          <details key={item.q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-gray-900 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown
                className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="px-4 pb-4 text-sm leading-relaxed text-gray-600">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
