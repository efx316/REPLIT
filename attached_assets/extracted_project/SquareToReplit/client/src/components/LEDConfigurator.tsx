import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Product, LedStripAttributes, LedStripConfig } from "@shared/schema";
import { Calculator, Zap, Ruler, Tag, ShoppingCart } from "lucide-react";

interface LEDConfiguratorProps {
  onClose?: () => void;
}

export default function LEDConfigurator({ onClose }: LEDConfiguratorProps) {
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [lengthMm, setLengthMm] = useState<number>(1000); // Default 1 meter
  const [tailWireMm, setTailWireMm] = useState<number>(200); // Default 200mm tail
  const [areaLabel, setAreaLabel] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const { toast } = useToast();

  // Fetch LED strip products
  const { data: ledProducts = [] } = useQuery({
    queryKey: ["/api/products", { kind: "led_strip" }],
    retry: false,
  });

  // Get selected product details
  const selectedProductData = useMemo(() => {
    return ledProducts.find((p: Product) => p.id === selectedProduct);
  }, [ledProducts, selectedProduct]);

  const attributes = selectedProductData?.attributes as LedStripAttributes | undefined;

  // Calculate pricing and specifications
  const calculations = useMemo(() => {
    if (!attributes || !lengthMm) {
      return { meters: 0, roundedMeters: 0, watts: 0, price: 0, actualLengthMm: 0 };
    }

    const cutIncrement = attributes.cutIncrementMm || 50;
    const actualLengthMm = Math.ceil(lengthMm / cutIncrement) * cutIncrement;
    const meters = lengthMm / 1000;
    const roundedMeters = actualLengthMm / 1000;
    const watts = roundedMeters * attributes.wattPerMeter;
    const price = roundedMeters * attributes.pricePerMeter;

    return { meters, roundedMeters, watts, price, actualLengthMm };
  }, [attributes, lengthMm]);

  // Validation
  const isValid = useMemo(() => {
    if (!selectedProduct || !areaLabel.trim() || !lengthMm) return false;
    if (attributes?.maxRunMeters && calculations.roundedMeters > attributes.maxRunMeters) return false;
    return true;
  }, [selectedProduct, areaLabel, lengthMm, attributes, calculations]);

  // Add to cart mutation
  const addToCartMutation = useMutation({
    mutationFn: async () => {
      const config: LedStripConfig = {
        lengthMm: calculations.actualLengthMm,
        tailWireMm,
      };

      await apiRequest("POST", "/api/cart", {
        productId: selectedProduct,
        quantity,
        label: areaLabel.trim(),
        config,
        unitPrice: calculations.price.toFixed(2),
      });
    },
    onSuccess: () => {
      toast({
        title: "Added to Cart",
        description: `${quantity}x ${selectedProductData?.name} (${calculations.roundedMeters}m) added to cart for "${areaLabel}"`,
      });
      
      // Invalidate cart queries
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      
      // Reset form
      setSelectedProduct("");
      setLengthMm(1000);
      setTailWireMm(200);
      setAreaLabel("");
      setQuantity(1);
      
      if (onClose) onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to add LED strip to cart. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAddToCart = () => {
    if (isValid) {
      addToCartMutation.mutate();
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          LED Strip Configurator
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Configure your custom LED strip with precise length and installation details
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Product Selection */}
        <div className="space-y-2">
          <Label htmlFor="product-select">LED Strip Type</Label>
          <Select value={selectedProduct} onValueChange={setSelectedProduct}>
            <SelectTrigger data-testid="select-led-product">
              <SelectValue placeholder="Choose an LED strip type" />
            </SelectTrigger>
            <SelectContent>
              {ledProducts.map((product: Product) => {
                const attrs = product.attributes as LedStripAttributes;
                return (
                  <SelectItem key={product.id} value={product.id}>
                    <div className="flex items-center justify-between w-full">
                      <span>{product.name}</span>
                      <div className="flex gap-1 ml-2">
                        <Badge variant="secondary">{attrs?.voltage}V</Badge>
                        <Badge variant="outline">{attrs?.ledType}</Badge>
                      </div>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        {selectedProductData && (
          <>
            {/* Length Configuration */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4" />
                <Label>Length Configuration</Label>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="length-input">Desired Length (mm)</Label>
                  <Input
                    id="length-input"
                    type="number"
                    value={lengthMm}
                    onChange={(e) => setLengthMm(Number(e.target.value))}
                    min={50}
                    max={attributes?.maxRunMeters ? attributes.maxRunMeters * 1000 : 10000}
                    step={attributes?.cutIncrementMm || 50}
                    data-testid="input-length"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="tail-wire-input">Tail Wire Length (mm)</Label>
                  <Input
                    id="tail-wire-input"
                    type="number"
                    value={tailWireMm}
                    onChange={(e) => setTailWireMm(Number(e.target.value))}
                    min={0}
                    max={2000}
                    step={50}
                    data-testid="input-tail-wire"
                  />
                </div>
              </div>

              {/* Length Slider */}
              <div className="space-y-2">
                <Label>Length: {(lengthMm / 1000).toFixed(2)}m</Label>
                <Slider
                  value={[lengthMm]}
                  onValueChange={(value) => setLengthMm(value[0])}
                  min={50}
                  max={attributes?.maxRunMeters ? attributes.maxRunMeters * 1000 : 5000}
                  step={attributes?.cutIncrementMm || 50}
                  className="w-full"
                  data-testid="slider-length"
                />
                <div className="text-xs text-muted-foreground">
                  Will be rounded to {calculations.actualLengthMm}mm (cut every {attributes?.cutIncrementMm || 50}mm)
                </div>
              </div>
            </div>

            {/* Area Label */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                <Label htmlFor="area-label">Installation Area</Label>
              </div>
              <Input
                id="area-label"
                placeholder="e.g., Kitchen Under Cabinet, Bathroom Mirror, Living Room Cove"
                value={areaLabel}
                onChange={(e) => setAreaLabel(e.target.value)}
                data-testid="input-area-label"
              />
              <p className="text-xs text-muted-foreground">
                Help contractors identify where this strip will be installed
              </p>
            </div>

            {/* Quantity */}
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                min={1}
                max={10}
                data-testid="input-quantity"
              />
            </div>

            {/* Calculations Display */}
            <Card className="bg-muted/50">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Zap className="h-4 w-4" />
                  Specifications
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Actual Length:</span>
                    <div className="font-medium">{calculations.roundedMeters.toFixed(2)}m</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Power Draw:</span>
                    <div className="font-medium">{calculations.watts.toFixed(1)}W</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Voltage:</span>
                    <div className="font-medium">{attributes?.voltage}V</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Waterproofing:</span>
                    <div className="font-medium">{attributes?.waterproofRating}</div>
                  </div>
                </div>

                <div className="border-t pt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Unit Price:</span>
                    <span className="text-lg font-bold text-primary">
                      ${calculations.price.toFixed(2)}
                    </span>
                  </div>
                  {quantity > 1 && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Total ({quantity} units):</span>
                      <span className="font-medium">
                        ${(calculations.price * quantity).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Validation Messages */}
            {attributes?.maxRunMeters && calculations.roundedMeters > attributes.maxRunMeters && (
              <div className="text-sm text-destructive">
                ⚠️ Length exceeds maximum run of {attributes.maxRunMeters}m for this LED strip
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                onClick={handleAddToCart}
                disabled={!isValid || addToCartMutation.isPending}
                className="flex-1"
                data-testid="button-add-to-cart"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                {addToCartMutation.isPending ? "Adding..." : "Add to Cart"}
              </Button>
              {onClose && (
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
              )}
            </div>
          </>
        )}

        {ledProducts.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No LED strip products available</p>
            <p className="text-sm">Contact admin to add LED strip products</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}