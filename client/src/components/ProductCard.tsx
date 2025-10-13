import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ShoppingCart, Package, Eye, Plus, ExternalLink, GitCompare, Heart } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import ProductDetailModal from "@/components/ProductDetailModal";
import { useComparison } from "@/contexts/ComparisonContext";
import { useWishlist } from "@/contexts/WishlistContext";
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

interface ProductCardProps {
  product: Product;
  variant?: "grid" | "list";
}

export default function ProductCard({ product, variant = "grid" }: ProductCardProps) {
  const { toast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const { isAuthenticated } = useAuth();
  const { addToComparison, removeFromComparison, isInComparison, comparisonProducts } = useComparison();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();

  const inComparison = isInComparison(product.id);
  const canAddMore = comparisonProducts.length < 4;
  const inWishlist = isInWishlist(product.id);

  // Add to cart mutation
  const addToCartMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/cart", {
        productId: product.id,
        quantity: 1,
      });
    },
    onSuccess: () => {
      toast({
        title: "Added to Cart",
        description: `${product.name} has been added to your cart.`,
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

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCartMutation.mutate();
  };

  const handleCompareToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (inComparison) {
      removeFromComparison(product.id);
      toast({
        title: "Removed from Comparison",
        description: `${product.name} removed from comparison.`,
      });
    } else {
      if (!canAddMore) {
        toast({
          title: "Comparison Limit Reached",
          description: "You can compare up to 4 products at a time.",
          variant: "destructive",
        });
        return;
      }
      addToComparison(product);
      toast({
        title: "Added to Comparison",
        description: `${product.name} added to comparison.`,
      });
    }
  };

  const handleWishlistToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      if (inWishlist) {
        await removeFromWishlist(product.id);
        toast({
          title: "Removed from Wishlist",
          description: `${product.name} removed from wishlist.`,
        });
      } else {
        await addToWishlist(product.id);
        toast({
          title: "Added to Wishlist",
          description: `${product.name} added to wishlist.`,
        });
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("sign in")) {
        toast({
          title: "Please Sign In",
          description: error.message,
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
      } else {
        toast({
          title: "Error",
          description: "Failed to update wishlist. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const isInStock = true; // Stock tracking removed for simplicity
  const price = parseFloat(product.price || "0");

  if (variant === "list") {
    return (
      <Card className="led-border hover:scale-[1.02] glow-effect" style={{transition: `all var(--led-transition-speed, 0.3s)`}}>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {/* Product Image Placeholder */}
            <div className="w-20 h-20 bg-secondary rounded-lg flex items-center justify-center flex-shrink-0">
              {product.imageUrl ? (
                <img 
                  src={product.imageUrl} 
                  alt={product.name}
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <Package className="text-secondary-foreground" size={24} />
              )}
            </div>
            
            {/* Product Details */}
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-foreground mb-1 truncate" data-testid={`product-name-${product.id}`}>
                {product.name}
              </h3>
              {product.sku && (
                <p className="text-xs text-muted-foreground mb-1">
                  SKU: {product.sku}
                </p>
              )}
              <p className="text-sm text-muted-foreground line-clamp-2">
                {product.description || "Professional LED component for electrical installations."}
              </p>
            </div>
            
            {/* Price and Actions */}
            <div className="text-right flex-shrink-0">
              {isAuthenticated ? (
                <p className="text-2xl font-bold text-primary mb-2" data-testid={`product-price-${product.id}`}>
                  ${price.toFixed(2)}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground mb-2" data-testid={`product-price-${product.id}`}>
                  Login to see pricing
                </p>
              )}
              <div className="flex gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant={inWishlist ? "default" : "outline"}
                      size="sm"
                      onClick={handleWishlistToggle}
                      data-testid={`wishlist-product-${product.id}`}
                    >
                      <Heart size={14} className={inWishlist ? "fill-current" : ""} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{inWishlist ? "Remove from wishlist" : "Add to wishlist"}</p>
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span 
                      className="inline-flex"
                      tabIndex={!inComparison && !canAddMore ? 0 : undefined}
                      aria-disabled={!inComparison && !canAddMore ? "true" : undefined}
                    >
                      <Button
                        variant={inComparison ? "default" : "outline"}
                        size="sm"
                        onClick={handleCompareToggle}
                        disabled={!inComparison && !canAddMore}
                        data-testid={`compare-product-${product.id}`}
                        style={!inComparison && !canAddMore ? { pointerEvents: 'none' } : undefined}
                      >
                        <GitCompare size={14} />
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      {!inComparison && !canAddMore
                        ? "Comparison limit reached (max 4)"
                        : inComparison
                        ? "Remove from comparison"
                        : "Add product to compare"}
                    </p>
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link href={`/product/${product.id}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        data-testid={`view-product-${product.id}`}
                      >
                        <ExternalLink size={14} />
                      </Button>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>View product details</p>
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span 
                      className="inline-flex"
                      tabIndex={addToCartMutation.isPending ? 0 : undefined}
                      aria-disabled={addToCartMutation.isPending ? "true" : undefined}
                    >
                      <Button
                        size="sm"
                        onClick={handleAddToCart}
                        disabled={addToCartMutation.isPending}
                        className="glow-effect"
                        data-testid={`add-to-cart-${product.id}`}
                        style={addToCartMutation.isPending ? { pointerEvents: 'none' } : undefined}
                      >
                        <ShoppingCart className="mr-1" size={14} />
                        {addToCartMutation.isPending ? "Adding..." : "Add"}
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{addToCartMutation.isPending ? "Please wait, adding to cart..." : "Add to cart"}</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Grid variant (default)
  return (
    <>
      <Card className="led-border hover:scale-105 glow-effect overflow-hidden" style={{transition: `all var(--led-transition-speed, 0.3s)`}}>
        <CardContent className="p-0">
        {/* Product Image */}
        <div className="aspect-square bg-secondary flex items-center justify-center overflow-hidden">
          {product.imageUrl ? (
            <img 
              src={product.imageUrl} 
              alt={product.name}
              className="w-full h-full object-cover hover:scale-110"
              style={{transition: `transform var(--led-transition-speed, 0.3s)`}}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-secondary to-muted">
              <Package className="text-secondary-foreground" size={48} />
            </div>
          )}
        </div>
        
        {/* Product Info */}
        <div className="p-4">
          <div className="mb-3">
            <h3 className="font-semibold text-foreground mb-1" data-testid={`product-name-${product.id}`}>
              {product.name}
            </h3>
            {product.sku && (
              <p className="text-xs text-muted-foreground mb-2">
                SKU: {product.sku}
              </p>
            )}
            <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">
              {product.description || "Professional LED component for electrical installations."}
            </p>
          </div>
          
          
          {/* Price and Actions */}
          <div className="flex justify-between items-center">
            {isAuthenticated ? (
              <p className="text-xl font-bold text-primary" data-testid={`product-price-${product.id}`}>
                ${price.toFixed(2)}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground" data-testid={`product-price-${product.id}`}>
                Login to see pricing
              </p>
            )}
            <div className="flex gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={inWishlist ? "default" : "outline"}
                    size="sm"
                    onClick={handleWishlistToggle}
                    data-testid={`wishlist-product-${product.id}`}
                  >
                    <Heart size={14} className={inWishlist ? "fill-current" : ""} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{inWishlist ? "Remove from wishlist" : "Add to wishlist"}</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span 
                    className="inline-flex"
                    tabIndex={!inComparison && !canAddMore ? 0 : undefined}
                    aria-disabled={!inComparison && !canAddMore ? "true" : undefined}
                  >
                    <Button
                      variant={inComparison ? "default" : "outline"}
                      size="sm"
                      onClick={handleCompareToggle}
                      disabled={!inComparison && !canAddMore}
                      data-testid={`compare-product-${product.id}`}
                      style={!inComparison && !canAddMore ? { pointerEvents: 'none' } : undefined}
                    >
                      <GitCompare size={14} />
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    {!inComparison && !canAddMore
                      ? "Comparison limit reached (max 4)"
                      : inComparison
                      ? "Remove from comparison"
                      : "Add product to compare"}
                  </p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link href={`/product/${product.id}`}>
                    <Button
                      variant="outline"
                      size="sm"
                      data-testid={`view-product-${product.id}`}
                    >
                      <ExternalLink size={14} />
                    </Button>
                  </Link>
                </TooltipTrigger>
                <TooltipContent>
                  <p>View product details</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span 
                    className="inline-flex"
                    tabIndex={addToCartMutation.isPending ? 0 : undefined}
                    aria-disabled={addToCartMutation.isPending ? "true" : undefined}
                  >
                    <Button
                      size="sm"
                      onClick={handleAddToCart}
                      disabled={addToCartMutation.isPending}
                      className="glow-effect"
                      data-testid={`add-to-cart-${product.id}`}
                      style={addToCartMutation.isPending ? { pointerEvents: 'none' } : undefined}
                    >
                      {addToCartMutation.isPending ? (
                        <div className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
                      ) : (
                        <Plus size={14} />
                      )}
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{addToCartMutation.isPending ? "Please wait, adding to cart..." : "Add to cart"}</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>
        </CardContent>
      </Card>
      
      {/* Keep modal for quick preview, but primarily use detail pages */}
      <ProductDetailModal
        productId={product.id}
        open={showModal}
        onOpenChange={setShowModal}
      />
    </>
  );
}
