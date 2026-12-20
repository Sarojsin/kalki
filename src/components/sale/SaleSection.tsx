"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { BadgePercent } from "lucide-react";
import SaleCard from "@/components/sale/SaleCard";
import { saleEndMs, type StorefrontSale } from "@/lib/sale";

/**
 * Home-page "On sale" section, directly below Offers.
 *
 * `serverNow` is captured when the server renders the page, so the first
 * client render produces the same countdown markup as the HTML. Once mounted,
 * the section ticks every second and drops any card whose sale has ended; when
 * the last one ends the whole section disappears.
 */
export default function SaleSection({
  initialSales,
  serverNow,
}: {
  initialSales: StorefrontSale[];
  serverNow: number;
}) {
  const t = useTranslations("home");
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const handle = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(handle);
  }, []);

  const live = useMemo(
    () => initialSales.filter((sale) => saleEndMs(sale) > now),
    [initialSales, now]
  );

  if (live.length === 0) return null;

  return (
    <section data-sale-section>
      <div className="mb-4 flex items-center gap-2">
        <BadgePercent aria-hidden="true" className="h-5 w-5 shrink-0 text-rose-600" />
        <h2 className="min-w-0 truncate text-lg font-bold text-rose-700">
          {t("onSale")}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5">
        {live.map((sale) => (
          <SaleCard key={sale._id} sale={sale} now={now} />
        ))}
      </div>
    </section>
  );
}
