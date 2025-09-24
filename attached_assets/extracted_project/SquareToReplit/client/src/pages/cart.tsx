import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import { ShoppingCart, Minus, Plus, Trash2, ArrowLeft, CreditCard, Zap, Ruler, Tag, Settings } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

interface Product {
  id: string;
  name: string;
  description?: string;
  sku?: string;
  price: string;
  imageUrl?: string;
  isActive?: boolean;
  kind?: string;
  attributes?: any;
}

interface CartItem {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  label?: string;
  config?: any;
  unitPrice?: string;
  product: Product; // Flattened join from backend
}

interface PowerSummary {
  id: string;
  name: string;
  totalLength: number;
  totalWattage: number;
  voltage: number;
  count: number;
}

export default function Cart() {
  const { toast } = useToast();

  // Fetch cart items
  const { data: cartItems = [], isLoading } = useQuery<CartItem[]>({
    queryKey: ["/api/cart"],
    retry: false,
  });

  // Fetch power summary for LED strips
  const { data: powerSummary = [] } = useQuery<PowerSummary[]>({
    queryKey: ["/api/cart/power-summary"],
    retry: false,
  });

  // Update cart item quantity
  const updateQuantityMutation = useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity: number }) => {
      await apiRequest("PUT", `/api/cart/${id}`, { quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update cart item",
        variant: "destructive",
      });
    },
  });

  // Remove cart item
  const removeItemMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/cart/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Item Removed",
        description: "Item has been removed from your cart",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to remove item from cart",
        variant: "destructive",
      });
    },
  });

  // Clear entire cart
  const clearCartMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/cart");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Cart Cleared",
        description: "All items have been removed from your cart",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to clear cart",
        variant: "destructive",
      });
    },
  });

  const updateQuantity = (id: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    updateQuantityMutation.mutate({ id, quantity: newQuantity });
  };

  const removeItem = (id: string) => {
    removeItemMutation.mutate(id);
  };

  const clearCart = () => {
    clearCartMutation.mutate();
  };

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => {
    // Use unitPrice for configured items (LED strips), otherwise use product price
    const price = item.unitPrice || item.product?.price || "0";
    const numericPrice = parseFloat(price);
    const quantity = item.quantity || 1; // Default to 1 if missing
    
    // Ensure we don't add NaN to the sum
    if (isNaN(numericPrice) || isNaN(quantity)) {
      return sum;
    }
    
    return sum + (numericPrice * quantity);
  }, 0);
  const tax = subtotal * 0.1; // 10% tax
  const shipping = subtotal > 100 ? 0 : 15; // Free shipping over $100
  const total = subtotal + tax + shipping;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading cart...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/products">
            <Button variant="ghost" size="sm" data-testid="back-to-products">
              <ArrowLeft className="mr-2" size={16} />
              Continue Shopping
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <ShoppingCart size={32} />
              Shopping Cart
            </h1>
            <p className="text-muted-foreground">
              {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'} in your cart
            </p>
          </div>
        </div>

        {cartItems.length === 0 ? (
          /* Empty Cart State */
          <Card className="text-center py-12">
            <CardContent>
              <ShoppingCart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Your cart is empty</h3>
              <p className="text-muted-foreground mb-6">
                Start adding some LED components and electrical supplies to get started.
              </p>
              <Link href="/products">
                <Button data-testid="start-shopping-button">
                  Start Shopping
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Cart Items</CardTitle>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={clearCart}
                    disabled={clearCartMutation.isPending}
                    data-testid="clear-cart-button"
                  >
                    <Trash2 className="mr-2" size={16} />
                    Clear Cart
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {cartItems.map((item) => {
                    const isLEDStrip = item.product?.kind === 'led_strip';
                    const config = item.config as any;
                    const attributes = item.product?.attributes as any;
                    const price = item.unitPrice || item.product?.price || "0.00";
                    
                    return (
                      <div key={item.id} className="p-4 bg-muted rounded-lg space-y-3">
                        <div className="flex items-start gap-4">
                          {/* Product Image Placeholder */}
                          <div className="w-16 h-16 bg-secondary rounded-md flex items-center justify-center flex-shrink-0">
                            {isLEDStrip ? (
                              <Zap className="text-secondary-foreground" size={20} />
                            ) : (
                              <ShoppingCart className="text-secondary-foreground" size={20} />
                            )}
                          </div>
                          
                          {/* Product Details */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <h4 className="font-medium" data-testid={`product-name-${item.id}`}>
                                  {item.product?.name || "Unknown Product"}
                                </h4>
                                <p className="text-sm text-muted-foreground" data-testid={`product-sku-${item.id}`}>
                                  SKU: {item.product?.sku || "N/A"}
                                </p>
                                
                                {/* LED Strip Configuration */}
                                {isLEDStrip && config && (
                                  <div className="mt-2 space-y-1">
                                    <div className="flex items-center gap-4 text-sm">
                                      <div className="flex items-center gap-1">
                                        <Ruler className="h-3 w-3" />
                                        <span>Length: {(config.lengthMm / 1000).toFixed(2)}m</span>
                                      </div>
                                      {config.tailWireMm > 0 && (
                                        <div className="flex items-center gap-1">
                                          <Settings className="h-3 w-3" />
                                          <span>Tail: {config.tailWireMm}mm</span>
                                        </div>
                                      )}
                                      {attributes?.voltage && (
                                        <Badge variant="secondary" className="text-xs">
                                          {attributes.voltage}V
                                        </Badge>
                                      )}
                                    </div>
                                    {attributes?.wattPerMeter && (
                                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                        <Zap className="h-3 w-3" />
                                        <span>Power: {((config.lengthMm / 1000) * attributes.wattPerMeter).toFixed(1)}W</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                                
                                {/* Installation Label */}
                                {item.label && (
                                  <div className="flex items-center gap-1 mt-2">
                                    <Tag className="h-3 w-3 text-primary" />
                                    <span className="text-sm font-medium text-primary">
                                      Installation: {item.label}
                                    </span>
                                  </div>
                                )}
                                
                                <p className="text-sm font-medium text-primary mt-2" data-testid={`product-price-${item.id}`}>
                                  ${price}
                                </p>
                              </div>
                              
                              {/* Remove Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(item.id)}
                                disabled={removeItemMutation.isPending}
                                className="text-destructive hover:text-destructive/80 flex-shrink-0"
                                data-testid={`remove-item-${item.id}`}
                              >
                                <Trash2 size={16} />
                              </Button>
                            </div>
                          </div>
                        </div>
                        
                        {/* Quantity Controls */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Quantity:</span>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              disabled={item.quantity <= 1 || updateQuantityMutation.isPending}
                              data-testid={`decrease-quantity-${item.id}`}
                            >
                              <Minus size={16} />
                            </Button>
                            <span className="w-12 text-center font-medium" data-testid={`quantity-${item.id}`}>
                              {item.quantity}
                            </span>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={updateQuantityMutation.isPending}
                              data-testid={`increase-quantity-${item.id}`}
                            >
                              <Plus size={16} />
                            </Button>
                          </div>
                          
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">Subtotal</p>
                            <p className="font-medium">
                              ${(parseFloat(price) * item.quantity).toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>

            {/* Order Summary */}
            <div>
              <Card className="led-border sticky top-8">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Power Summary for LED Strips */}
                  {powerSummary.length > 0 && (
                    <>
                      <div className="bg-muted/50 p-3 rounded-lg space-y-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Zap className="h-4 w-4" />
                          Power Requirements
                        </div>
                        {powerSummary.map((summary: any, index: number) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span>{summary.voltage}V LED strips:</span>
                            <div className="text-right">
                              <div>{summary.totalWatts.toFixed(1)}W</div>
                              <div className="text-xs text-muted-foreground">
                                ({summary.requiredWattsWithHeadroom}W recommended)
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <Separator />
                    </>
                  )}
                  
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span data-testid="subtotal-amount">${subtotal.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span>Tax (10%):</span>
                    <span data-testid="tax-amount">${tax.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span>Shipping:</span>
                    <span data-testid="shipping-amount">
                      {shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`}
                    </span>
                  </div>
                  
                  {shipping === 0 && (
                    <div className="text-sm text-primary">
                      🎉 Free shipping on orders over $100!
                    </div>
                  )}
                  
                  <Separator />
                  
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total:</span>
                    <span className="text-primary" data-testid="total-amount">
                      ${total.toFixed(2)}
                    </span>
                  </div>
                  
                  <Link href="/checkout">
                    <Button className="w-full glow-effect" size="lg" data-testid="checkout-button">
                      <CreditCard className="mr-2" size={20} />
                      Proceed to Checkout
                    </Button>
                  </Link>
                  
                  <p className="text-xs text-center text-muted-foreground">
                    Secure payment powered by Square
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
