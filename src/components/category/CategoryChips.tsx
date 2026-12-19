import { Link } from "@/i18n/navigation";
import { imageSrc } from "@/lib/images";

export interface CategoryChipData {
  _id: string;
  slug: string;
  name_en: string;
  name_ne?: string;
  imageUrl?: string;
}

/**
 * The category chip row shown on the home and search pages. Shared so both
 * pages always look the same: a swipeable row on mobile, wrapping chips on
 * larger screens.
 */
export default function CategoryChips({
  categories,
  locale,
}: {
  categories: CategoryChipData[];
  locale: string;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0">
      {categories.map((category) => {
        const name =
          locale === "ne" && category.name_ne
            ? category.name_ne
            : category.name_en;

        return (
          <Link
            key={category._id}
            href={`/category/${category.slug}`}
            className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-white/80 px-3 text-xs font-medium text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-700 hover:text-white sm:min-h-9"
          >
            {category.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageSrc(category.imageUrl, 96)}
                alt=""
                className="h-5 w-5 rounded-full object-cover"
                loading="lazy"
              />
            ) : (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-[10px] font-bold text-white">
                {name.charAt(0)}
              </span>
            )}
            <span className="line-clamp-1">{name}</span>
          </Link>
        );
      })}
    </div>
  );
}
