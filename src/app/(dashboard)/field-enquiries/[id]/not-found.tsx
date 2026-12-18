import { FileQuestion } from "lucide-react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { getServerLocale } from "@/i18n/get-server-locale";
import { translate } from "@/i18n/translations";

export default async function FieldEnquiryNotFound() {
  const locale = await getServerLocale();

  return (
    <Alert>
      <FileQuestion />
      <AlertTitle>{translate(locale, "fieldEnquiries.notFound")}</AlertTitle>
    </Alert>
  );
}
