import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { developerProfileSchema } from "@/lib/validation";
import {
  getDeveloperProfile,
  saveDeveloperProfile,
} from "@/lib/settings";

export const GET = withErrorHandling("settings.developer.get", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  return NextResponse.json(await getDeveloperProfile());
});

export const PUT = withErrorHandling(
  "settings.developer.put",
  async (request: Request) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const parsed = await parseJson(request, developerProfileSchema);
    if (!parsed.ok) return parsed.response;

    await saveDeveloperProfile(parsed.data);
    // The footer link and the /developed page read this profile.
    revalidatePath("/", "layout");
    return NextResponse.json({ success: true });
  }
);
