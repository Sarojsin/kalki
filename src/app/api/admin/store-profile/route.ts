import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { storeProfileSchema } from "@/lib/validation";
import { getStoreProfile, saveStoreProfile } from "@/lib/settings";

export const GET = withErrorHandling("settings.profile.get", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  return NextResponse.json(await getStoreProfile());
});

export const PUT = withErrorHandling(
  "settings.profile.put",
  async (request: Request) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const parsed = await parseJson(request, storeProfileSchema);
    if (!parsed.ok) return parsed.response;

    await saveStoreProfile(parsed.data);
    // Static storefront pages (FAQ, policies, ...) render the footer chat
    // links from these settings, so refresh them when the profile changes.
    revalidatePath("/", "layout");
    return NextResponse.json({ success: true });
  }
);
