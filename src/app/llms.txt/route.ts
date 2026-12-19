import { SITE_CONTACT, SITE_NAME, SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

/**
 * llms.txt: a compact, plain-text summary for AI assistants and answer
 * engines (https://llmstxt.org). Kept short and link-oriented.
 */
export function GET() {
  const body = `# ${SITE_NAME}

> ${SITE_NAME} is a neighborhood grocery and departmental store in Kathmandu, Nepal, offering home delivery of groceries, household essentials, personal care products and daily necessities. The storefront is available in English and Nepali.

## What we offer
- Groceries and fresh food
- Household essentials
- Personal care products
- Beverages and daily necessities
- Home delivery within a distance-based service radius around our Machhegaun shop, with a distance-based delivery fee and free delivery above a threshold amount

## Payment
- Cash on delivery
- QR payment (eSewa / bank apps), verified by the store owner

## Ordering
- Browse products, add to cart, drop a delivery pin on the map, and place the order online.
- Each order gets a private link showing its status (new, confirmed, out for delivery, delivered, cancelled).

## Contact
- Address: ${SITE_CONTACT.addressLine}
- Email: ${SITE_CONTACT.email}

## Main pages
- [Home](${SITE_URL}/)
- [About](${SITE_URL}/about)
- [Delivery information](${SITE_URL}/delivery)
- [FAQ](${SITE_URL}/faq)
- [Contact](${SITE_URL}/contact)
- [Policies](${SITE_URL}/policies)
- [Sitemap](${SITE_URL}/sitemap.xml)
`;

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
