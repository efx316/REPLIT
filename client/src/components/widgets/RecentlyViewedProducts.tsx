import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, ChevronRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface Product {
  id: string;
  name: string;
  description?: string;
  sku?: string;
  price: string;
  imageUrl?: string;
  isActive?: boolean;
}

interface RecentlyViewedItem {
  id: string;
  userId: string;
  productId: string;
  viewedAt: string;
  product: Product;
}

interface RecentlyViewedProductsProps {
  limit?: number;
  showHeader?: boolean;
  variant?: "compact" | "full";
}

export default function RecentlyViewedProducts({ 
  limit = 6, 
  showHeader = true,
  variant = "full" 
}: RecentlyViewedProductsProps) {
  const { isAuthenticated } = useAuth();

  // Fetch recently viewed products
  const { data: recentlyViewed = [], isLoading } = useQuery<RecentlyViewedItem[]>({
    queryKey: [`/api/recently-viewed?limit=${limit}`],
    enabled: isAuthenticated,
    retry: false,
  });

  // Don't render if not authenticated or no items
  if (!isAuthenticated || (!isLoading && recentlyViewed.length === 0)) {
    return null;
  }

  if (isLoading) {
    return (
      <Card>
        {showHeader && (
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Recently Viewed
            </CardTitle>
          </CardHeader>
        )}
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[...Array(limit)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-muted rounded-lg h-32 mb-2"></div>
                <div className="bg-muted rounded h-4 mb-1"></div>
                <div className="bg-muted rounded h-3 w-2/3"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (variant === "compact") {
    return (
      <div className="space-y-3">
        {showHeader && (
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Recently Viewed
            </h3>
            <Link href="/products">
              <Button variant="ghost" size="sm" className="gap-1">
                View All <ChevronRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {recentlyViewed.map((item) => (
            <Link 
              key={item.id} 
              href={`/product/${item.product.id}`}
              className="group"
            >
              <div className="relative overflow-hidden rounded-lg border border-border bg-card transition-all hover:shadow-lg hover:border-primary">
                <div className="aspect-square bg-muted flex items-center justify-center">
                  {item.product.imageUrl ? (
                    <img 
                      src={item.product.imageUrl} 
                      alt={item.product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <Eye className="w-8 h-8 text-muted-foreground" />
                  )}
                </div>
                <div className="p-2">
                  <p className="text-xs font-medium line-clamp-2 group-hover:text-primary transition-colors">
                    {item.product.name}
                  </p>
                  {parseFloat(item.product.price) > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      ${parseFloat(item.product.price).toFixed(2)}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Card>
      {showHeader && (
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Recently Viewed
            </CardTitle>
            <Link href="/products">
              <Button variant="ghost" size="sm" className="gap-1">
                View All <ChevronRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </CardHeader>
      )}
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {recentlyViewed.map((item) => (
            <Link 
              key={item.id} 
              href={`/product/${item.product.id}`}
              className="group"
            >
              <div className="relative overflow-hidden rounded-lg border border-border bg-card transition-all hover:shadow-lg hover:border-primary">
                <div className="aspect-square bg-muted flex items-center justify-center">
                  {item.product.imageUrl ? (
                    <img 
                      src={item.product.imageUrl} 
                      alt={item.product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <Eye className="w-8 h-8 text-muted-foreground" />
                  )}
                </div>
                <div className="p-3">
                  <h4 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
                    {item.product.name}
                  </h4>
                  {item.product.sku && (
                    <p className="text-xs text-muted-foreground mt-1">
                      SKU: {item.product.sku}
                    </p>
                  )}
                  {parseFloat(item.product.price) > 0 && (
                    <p className="text-sm font-semibold mt-2">
                      ${parseFloat(item.product.price).toFixed(2)}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
