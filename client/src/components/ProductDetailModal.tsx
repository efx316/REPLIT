import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ShoppingCart, Package, X } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

interface ProductVariant {
  id: string;
  name: string;
  sku?: string;
  price: string;
  variantType: "kelvin" | "voltage";
  kelvin?: number;
  voltage?: number;
}

interface ProductWithVariants {
  id: string;
  name: string;
  description?: string;
  sku?: string;
  price: string;
  imageUrl?: string;
  isActive?: boolean;
  variants?: ProductVariant[];
  selectedVariantId?: string;
  selectedVariant?: ProductVariant;
}

interface ProductDetailModalProps {
  productId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ProductDetailModal({ productId, open, onOpenChange }: ProductDetailModalProps) {
  const { toast } = useToast();
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");

  // Fetch product with variants
  const { data: productData, isLoading } = useQuery<ProductWithVariants>({
    queryKey: [`/api/products/${productId}`],
    enabled: open && !!productId,
    retry: false,
  });

  const product = productData;
  const variants = product?.variants || [];

  // Group variants by type
  const kelvinVariants = variants.filter(v => v.variantType === "kelvin");
  const voltageVariants = variants.filter(v => v.variantType === "voltage");

  // Find currently selected variant or use master product
  const currentVariant = selectedVariantId 
    ? variants.find(v => v.id === selectedVariantId)
    : product?.selectedVariant || null;

  const displayProduct = currentVariant || product;
  const displayPrice = parseFloat(displayProduct?.price || "0");

  // Set initial selected variant
  useEffect(() => {
    if (product && open) {
      if (product.selectedVariantId) {
        setSelectedVariantId(product.selectedVariantId);
      } else if (variants.length > 0) {
        // Auto-select first variant if no selection
        setSelectedVariantId(variants[0].id);
      } else {
        setSelectedVariantId("");
      }
    }
  }, [product, open, variants]);

  // Add to cart mutation
  const addToCartMutation = useMutation({
    mutationFn: async () => {
      const productToAdd = currentVariant?.id || product?.id;
      if (!productToAdd) throw new Error("No product selected");
      
      await apiRequest("POST", "/api/cart", {
        productId: productToAdd,
        quantity: 1,
      });
    },
    onSuccess: () => {
      toast({
        title: "Added to Cart",
        description: `${displayProduct?.name} has been added to your cart.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      onOpenChange(false);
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

  const handleAddToCart = () => {
    addToCartMutation.mutate();
  };

  const handleVariantChange = (variantId: string) => {
    setSelectedVariantId(variantId);
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="product-detail-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span data-testid="modal-product-name">{product?.name || "Loading..."}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              data-testid="close-modal"
            >
              <X size={20} />
            </Button>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : product ? (
          <div className="space-y-6">
            {/* Product Image */}
            <div className="w-full h-64 bg-secondary rounded-lg flex items-center justify-center overflow-hidden">
              {product.imageUrl ? (
                <img 
                  src={product.imageUrl} 
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-secondary to-muted">
                  <Package className="text-secondary-foreground" size={64} />
                </div>
              )}
            </div>

            {/* Product Info */}
            <div>
              <h2 className="text-2xl font-bold mb-2" data-testid="product-title">
                {product.name}
              </h2>
              
              {displayProduct?.sku && (
                <p className="text-sm text-muted-foreground mb-3" data-testid="product-sku">
                  SKU: {displayProduct.sku}
                </p>
              )}
              
              <p className="text-muted-foreground mb-4" data-testid="product-description">
                {product.description || "Professional LED component for electrical installations."}
              </p>
            </div>

            {/* Variant Selectors */}
            {(kelvinVariants.length > 0 || voltageVariants.length > 0) && (
              <div className="space-y-4">
                <h3 className="font-semibold">Options:</h3>
                
                {kelvinVariants.length > 0 && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">Color Temperature</label>
                    <Select 
                      value={kelvinVariants.find(v => v.id === selectedVariantId)?.id || ""}
                      onValueChange={handleVariantChange}
                      data-testid="kelvin-selector"
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select color temperature" />
                      </SelectTrigger>
                      <SelectContent>
                        {kelvinVariants.map(variant => (
                          <SelectItem key={variant.id} value={variant.id}>
                            {variant.kelvin}K - ${parseFloat(variant.price).toFixed(2)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {voltageVariants.length > 0 && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">Voltage</label>
                    <Select 
                      value={voltageVariants.find(v => v.id === selectedVariantId)?.id || ""}
                      onValueChange={handleVariantChange}
                      data-testid="voltage-selector"
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select voltage" />
                      </SelectTrigger>
                      <SelectContent>
                        {voltageVariants.map(variant => (
                          <SelectItem key={variant.id} value={variant.id}>
                            {variant.voltage}V - ${parseFloat(variant.price).toFixed(2)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            {/* Price and Add to Cart */}
            <div className="flex items-center justify-between pt-4 border-t">
              <div>
                <p className="text-3xl font-bold text-primary" data-testid="modal-product-price">
                  ${displayPrice.toFixed(2)}
                </p>
                {currentVariant && (
                  <Badge variant="secondary" className="mt-1">
                    {currentVariant.variantType === "kelvin" ? `${currentVariant.kelvin}K` : `${currentVariant.voltage}V`}
                  </Badge>
                )}
              </div>
              
              <Button
                size="lg"
                onClick={handleAddToCart}
                disabled={addToCartMutation.isPending}
                className="glow-effect"
                data-testid="modal-add-to-cart"
              >
                <ShoppingCart className="mr-2" size={20} />
                {addToCartMutation.isPending ? "Adding..." : "Add to Cart"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Product not found.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}