import { ShopsList } from "@/components/platform/shops-list";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function PlatformShopsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  return (
    <ShopsList
      initialCity={first(params.city)}
      initialStatus={first(params.status)}
      initialQuery={first(params.q)}
    />
  );
}
