import { jsonLdString } from "@/lib/seo";

/**
 * Renders schema.org structured data. Server component; no interactivity.
 */
export default function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdString(data) }}
    />
  );
}
