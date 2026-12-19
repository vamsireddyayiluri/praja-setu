import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { ApiError, apiErrorFromException } from "@/lib/utils/api-response";
import { uuidSchema } from "@/lib/validations/common";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireApiUser();
    const id = uuidSchema.parse((await params).id);
    const client = await createClient();
    // Both attachment lookup and Storage signing run under the officer's RLS session.
    const { data, error } = await client
      .from("attachments")
      .select("storage_path, grievance_id")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new ApiError("SERVICE_UNAVAILABLE", "Evidence unavailable.");
    if (!data || data.storage_path.split("/")[0] !== data.grievance_id)
      throw new ApiError("NOT_FOUND", "Evidence unavailable.");
    const signed = await client.storage
      .from("grievance-evidence")
      .createSignedUrl(data.storage_path, 60);
    if (signed.error || !signed.data) throw new ApiError("NOT_FOUND", "Evidence unavailable.");
    const response = NextResponse.redirect(signed.data.signedUrl, 302);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch (error) {
    return apiErrorFromException(error);
  }
}
