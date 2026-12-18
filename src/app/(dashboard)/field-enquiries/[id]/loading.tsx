import { Skeleton } from "@/components/ui/skeleton";

export default function FieldEnquiryDetailLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-5 w-24" />
      </div>
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
