import { useEffect } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useComparison } from "@/contexts/ComparisonContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { X, ShoppingCart, GitCompare, Package } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useAuth } from "@/hooks/useAuth";

export default function ComparePage() {
  const { comparisonProducts, removeFromComparison, clearComparison } = useComparison();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (comparisonProducts.length === 0) {
      setLocation("/products");
    }
  }, [comparisonProducts.length, setLocation]);

  const addToCartMutation = useMutation({
    mutationFn: async (productId: string) => {
      await apiRequest("POST", "/api/cart", {
        productId,
        quantity: 1,
      });
    },
    onSuccess: (_, productId) => {
      const product = comparisonProducts.find(p => p.id === productId);
      toast({
        title: "Added to Cart",
        description: `${product?.name} has been added to your cart.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Please Sign In",
          description: "You need to sign in to add items to your cart.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to add item to cart. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Extract all unique specification keys
  const allSpecKeys = Array.from(
    new Set(
      comparisonProducts.flatMap(p => 
        p.specifications ? Object.keys(p.specifications) : []
      )
    )
  );

  if (comparisonProducts.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <GitCompare className="text-primary" size={32} />
            <h1 className="text-3xl font-bold">Product Comparison</h1>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setLocation("/products")}
            >
              Back to Products
            </Button>
            <Button
              variant="destructive"
              onClick={clearComparison}
            >
              Clear All
            </Button>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto">
          <div className="min-w-[800px]">
            {/* Product Headers */}
            <div className="grid gap-4 mb-4" style={{ gridTemplateColumns: `200px repeat(${comparisonProducts.length}, 1fr)` }}>
              <div className="font-semibold text-lg flex items-end pb-2">
                Products
              </div>
              {comparisonProducts.map((product) => (
                <Card key={product.id} className="led-border glow-effect">
                  <CardContent className="p-4">
                    <div className="relative">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="absolute -top-2 -right-2"
                        onClick={() => removeFromComparison(product.id)}
                      >
                        <X size={16} />
                      </Button>
                      
                      <div className="aspect-square bg-secondary rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                        {product.imageUrl ? (
                          <img 
                            src={product.imageUrl} 
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="text-secondary-foreground" size={48} />
                        )}
                      </div>
                      
                      <h3 className="font-semibold mb-2 text-sm">{product.name}</h3>
                      {isAuthenticated ? (
                        <p className="text-2xl font-bold text-primary mb-3">
                          ${parseFloat(product.price).toFixed(2)}
                        </p>
                      ) : (
                        <p className="text-sm text-muted-foreground mb-3">
                          Login to see pricing
                        </p>
                      )}
                      
                      <Button
                        className="w-full glow-effect"
                        size="sm"
                        onClick={() => addToCartMutation.mutate(product.id)}
                        disabled={addToCartMutation.isPending}
                      >
                        <ShoppingCart className="mr-2" size={14} />
                        Add to Cart
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Separator className="my-6" />

            {/* Basic Information */}
            <div className="space-y-2 mb-6">
              <div className="grid gap-4" style={{ gridTemplateColumns: `200px repeat(${comparisonProducts.length}, 1fr)` }}>
                <div className="font-semibold py-2">Category</div>
                {comparisonProducts.map((product) => (
                  <div key={product.id} className="py-2">
                    <Badge variant="secondary">
                      {product.category || "General"}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <Separator className="my-6" />

            {/* Specifications */}
            {allSpecKeys.length > 0 && (
              <>
                <h2 className="text-xl font-semibold mb-4">Specifications</h2>
                <div className="space-y-2">
                  {allSpecKeys.map((key) => (
                    <div
                      key={key}
                      className="grid gap-4 hover:bg-muted/50 py-2 rounded transition-colors"
                      style={{ gridTemplateColumns: `200px repeat(${comparisonProducts.length}, 1fr)` }}
                    >
                      <div className="font-medium capitalize">
                        {key.replace(/_/g, ' ')}
                      </div>
                      {comparisonProducts.map((product) => (
                        <div key={product.id} className="text-muted-foreground">
                          {product.specifications?.[key] || '—'}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </>
            )}

            {allSpecKeys.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <p>No detailed specifications available for comparison.</p>
                <p className="text-sm mt-2">Products can still be compared by price and category.</p>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Warning */}
        <div className="lg:hidden mt-8 p-4 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground text-center">
            💡 Tip: For the best comparison experience, view this page on a larger screen or scroll horizontally.
          </p>
        </div>
      </div>

      <Footer />
    </div>
  );
}
