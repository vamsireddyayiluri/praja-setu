import { FileQuestion } from "lucide-react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { getServerLocale } from "@/i18n/get-server-locale";
import { translate } from "@/i18n/translations";

export default async function GrievanceNotFound() {
  const locale = await getServerLocale();

  return (
    <Alert>
      <FileQuestion />
      <AlertTitle>{translate(locale, "grievances.notFound")}</AlertTitle>
    </Alert>
  );
}
