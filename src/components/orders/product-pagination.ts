import type { PageResponse, ProductResponse } from "@/services/admin-api.service";

export function nextProductPage(
  page: PageResponse<ProductResponse> | ProductResponse[],
  pageIndex: number,
): number | undefined {
  if (Array.isArray(page) || page.last || !page.content.length) return undefined;
  const nextPage = pageIndex + 1;
  return nextPage < page.totalPages ? nextPage : undefined;
}
