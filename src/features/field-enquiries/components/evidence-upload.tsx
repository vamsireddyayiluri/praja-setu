"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/i18n/locale-context";
import { wording, errorLabel } from "@/i18n/labels";
import { uploadEvidenceFile } from "@/lib/storage/evidence";
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENT_SIZE_BYTES,
} from "@/lib/validations/attachments";
import { Button } from "@/components/ui/button";
export function EvidenceUpload({ visitId, grievanceId }: { visitId: string; grievanceId: string }) {
  const { locale } = useLocale();
  const router = useRouter();
  const w = (te: string, en: string) => wording(locale, te, en);
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function upload() {
    if (!file) return;
    if (
      !ALLOWED_ATTACHMENT_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_ATTACHMENT_MIME_TYPES)[number],
      ) ||
      file.size > MAX_ATTACHMENT_SIZE_BYTES ||
      !file.size
    ) {
      setMessage(
        w(
          "PDF, JPEG లేదా PNG ఫైల్ ఎంచుకోండి (10 MB లోపు).",
          "Choose a PDF, JPEG or PNG file up to 10 MB.",
        ),
      );
      return;
    }
    setPending(true);
    setMessage("");
    try {
      const { storagePath } = await uploadEvidenceFile({ grievanceId, entityId: visitId, file });
      const response = await fetch("/api/attachments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: "field_visit",
          entityId: visitId,
          grievanceId,
          storagePath,
          fileName: file.name,
          mimeType: file.type,
          fileSizeBytes: file.size,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        setMessage(errorLabel(json.error?.code, locale));
        return;
      }
      setMessage(
        w(
          "ఆధారం లింక్ అయింది. ఇదే ఫైల్‌ను మళ్లీ పంపితే నకలు సృష్టించబడదు.",
          "Evidence linked. Retrying the same file will not create a duplicate.",
        ),
      );
      setFile(null);
      router.refresh();
    } catch {
      setMessage(
        w(
          "అప్‌లోడ్ పూర్తికాలేదు. అదే ఫైల్‌ను మళ్లీ ఎంచుకుని ప్రయత్నించండి; నివేదిక ఇప్పటికే సేవ్ అయింది.",
          "Upload did not complete. Reselect the same file and retry; your report is already saved.",
        ),
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="space-y-2 rounded-lg border p-3">
      <p className="text-sm">
        {w(
          "సేవ్ అయిన నివేదికకు ఆధారం చేర్చండి / మళ్లీ ప్రయత్నించండి. పేజీని మూసినా నివేదిక నిలుస్తుంది; ఫైల్‌ను మళ్లీ ఎంచుకోండి.",
          "Add or retry evidence for this saved report. The report survives reload; reselect the file to resume.",
        )}
      </p>
      <label className="block text-sm">
        {w("ఆధార ఫైల్", "Evidence file")}
        <input
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          className="block min-h-11 w-full py-2"
          disabled={pending}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      <Button type="button" variant="outline" disabled={!file || pending} onClick={upload}>
        {pending ? w("అప్‌లోడ్ జరుగుతోంది…", "Uploading…") : w("ఆధారం అప్‌లోడ్ చేయండి", "Upload evidence")}
      </Button>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
