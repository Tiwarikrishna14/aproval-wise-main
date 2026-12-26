import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ChevronDown, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { productRecords, productsApi, type ProductResponse } from "@/services/admin-api.service";
import { nextProductPage } from "@/components/orders/product-pagination";

export function ProductPicker({
  customerSellCode,
  selectedIds,
  onToggle,
  disabled,
}: {
  customerSellCode: string;
  selectedIds: number[];
  onToggle: (product: ProductResponse, checked: boolean) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [sentinel, setSentinel] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const query = useInfiniteQuery({
    queryKey: ["orders", "form", "products", customerSellCode, debouncedSearch],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) =>
      (
        await productsApi.list({
          page: pageParam,
          size: 20,
          customerSellCode,
          search: debouncedSearch || undefined,
        })
      ).data,
    getNextPageParam: (lastPage, _pages, lastPageParam) => nextProductPage(lastPage, lastPageParam),
    enabled: Boolean(customerSellCode),
    retry: false,
    staleTime: 60 * 1000,
  });
  const { fetchNextPage, hasNextPage, isFetching, isError } = query;
  const searchPending = search.trim() !== debouncedSearch;
  const products = [
    ...new Map(
      (query.data?.pages ?? []).flatMap(productRecords).map((product) => [product.id, product]),
    ).values(),
  ];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [customerSellCode, debouncedSearch]);

  useEffect(() => {
    if (!open || !sentinel || !hasNextPage || isFetching || isError || searchPending) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void fetchNextPage();
      },
      { root: scrollRef.current, rootMargin: "80px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [open, sentinel, fetchNextPage, hasNextPage, isFetching, isError, searchPending]);

  return (
    <div className="space-y-3 border-b border-border p-4">
      <Label htmlFor="order-product-picker">Products</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id="order-product-picker"
            type="button"
            variant="outline"
            className="h-10 w-full justify-between font-normal"
            disabled={!customerSellCode || disabled}
          >
            <span>
              {selectedIds.length
                ? `${selectedIds.length} product${selectedIds.length === 1 ? "" : "s"} selected`
                : "Select products"}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-2"
          aria-label="Select products"
        >
          <div className="space-y-2">
            <Label htmlFor="order-product-search" className="sr-only">
              Search products
            </Label>
            <Input
              id="order-product-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
              placeholder="Search products"
              disabled={!customerSellCode || disabled}
            />
            <p className="text-xs text-muted-foreground">
              Select products using the checkboxes. Scroll to load more. {selectedIds.length}{" "}
              selected.
            </p>
          </div>
          <div
            ref={scrollRef}
            className="max-h-72 overflow-y-auto rounded-md border border-border"
            aria-label="Available products"
            aria-busy={query.isFetching || searchPending}
          >
            {!customerSellCode ? (
              <p className="p-4 text-sm text-muted-foreground">
                Select a customer to load products.
              </p>
            ) : null}
            {!searchPending &&
              products.map((product) => (
                <label
                  key={product.id}
                  className="flex cursor-pointer items-center gap-3 border-b border-border px-3 py-3 last:border-0 hover:bg-muted/50"
                >
                  <Checkbox
                    checked={selectedIds.includes(product.id)}
                    onCheckedChange={(checked) => onToggle(product, checked === true)}
                    disabled={disabled}
                    aria-label={`Select ${product.itemDescription || product.navItemCode || `Product ${product.id}`}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">
                      {product.itemDescription || product.navItemCode || `Product ${product.id}`}
                    </span>
                  </span>
                  <span className="text-sm tabular-nums">
                    INR {Number(product.unitRate ?? 0).toLocaleString("en-IN")}
                  </span>
                </label>
              ))}
            {customerSellCode && (query.isFetching || searchPending) ? (
              <div
                role="status"
                className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground"
              >
                <LoaderCircle className="h-4 w-4 animate-spin" />
                {query.isFetchingNextPage ? "Loading more products..." : "Loading products..."}
              </div>
            ) : null}
            {query.isError && !searchPending ? (
              <div role="alert" className="space-y-2 p-4 text-sm">
                <p>
                  {query.isFetchNextPageError
                    ? "Could not load more products. Your selections are saved."
                    : "Could not load products."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    query.isFetchNextPageError ? void query.fetchNextPage() : void query.refetch()
                  }
                >
                  Retry
                </Button>
              </div>
            ) : null}
            {customerSellCode &&
            !query.isFetching &&
            !searchPending &&
            !query.isError &&
            query.data ? (
              !products.length ? (
                <p role="status" className="p-4 text-sm text-muted-foreground">
                  {debouncedSearch ? "No products match your search." : "No products available."}
                </p>
              ) : !query.hasNextPage ? (
                <p className="p-3 text-center text-xs text-muted-foreground">
                  All products loaded.
                </p>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => void query.fetchNextPage()}
                >
                  Load more products
                </Button>
              )
            ) : null}
            <div ref={setSentinel} className="h-px" aria-hidden="true" />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
