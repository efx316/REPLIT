import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { CreditCard, Shield, Lock, ArrowLeft, Package, Zap, Plus, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { isUnauthorizedError } from "@/lib/authUtils";

interface ShippingAddress {
  firstName: string;
  lastName: string;
  address: string;
  city: string;
  state: string;
  postcode: string;
  phone: string;
}

interface BillingAddress extends ShippingAddress {
  email: string;
}

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [selectedPSUs, setSelectedPSUs] = useState<Set<string>>(new Set());

  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    firstName: "",
    lastName: "",
    address: "",
    city: "",
    state: "QLD",
    postcode: "",
    phone: "",
  });

  const [billingAddress, setBillingAddress] = useState<BillingAddress>({
    firstName: "",
    lastName: "",
    address: "",
    city: "",
    state: "QLD",
    postcode: "",
    phone: "",
    email: "",
  });

  // Fetch cart items
  const { data: cartItems = [], isLoading } = useQuery({
    queryKey: ["/api/cart"],
    retry: false,
  }) as { data: any[]; isLoading: boolean };

  // Fetch power supply recommendations
  const { data: powerRecommendations = [] } = useQuery({
    queryKey: ["/api/power-supply/recommendations"],
    enabled: cartItems.length > 0,
    retry: false,
  }) as { data: any[] };

  // Auto-select recommended PSUs (opt-out behavior)
  useEffect(() => {
    if (powerRecommendations.length > 0) {
      const recommendedPSUIds = powerRecommendations.map((rec: any) => rec.product.id);
      setSelectedPSUs(new Set(recommendedPSUIds));
    }
  }, [powerRecommendations]);

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/checkout", {
        shippingAddress,
        billingAddress: sameAsShipping ? { ...shippingAddress, email: billingAddress.email } : billingAddress,
        selectedPSUs: Array.from(selectedPSUs),
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Order Created",
        description: `Order placed successfully! Total: $${data.total}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      setLocation("/orders");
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
        description: "Failed to create order. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Calculate totals with support for configured products
  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.unitPrice || item.product?.price || "0";
    return sum + (parseFloat(price) * item.quantity);
  }, 0);
  
  // Calculate total with selected PSUs
  const psuTotal = Array.from(selectedPSUs).reduce((sum, psuId) => {
    const psu = powerRecommendations.find((p: any) => p.product.id === psuId);
    return sum + (psu ? parseFloat(psu.product.price) : 0);
  }, 0);
  const finalSubtotal = subtotal + psuTotal;
  const tax = finalSubtotal * 0.1; // 10% tax
  const shipping = finalSubtotal > 100 ? 0 : 15; // Free shipping over $100
  const total = finalSubtotal + tax + shipping;

  const handleShippingChange = (field: keyof ShippingAddress, value: string) => {
    setShippingAddress(prev => ({ ...prev, [field]: value }));
    if (sameAsShipping && field !== "phone") {
      setBillingAddress(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleBillingChange = (field: keyof BillingAddress, value: string) => {
    setBillingAddress(prev => ({ ...prev, [field]: value }));
  };

  const togglePSU = (psuId: string) => {
    setSelectedPSUs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(psuId)) {
        newSet.delete(psuId);
      } else {
        newSet.add(psuId);
      }
      return newSet;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    const requiredShippingFields: (keyof ShippingAddress)[] = ['firstName', 'lastName', 'address', 'city', 'state', 'postcode'];
    const missingShippingFields = requiredShippingFields.filter(field => !shippingAddress[field]);
    
    if (missingShippingFields.length > 0 || !billingAddress.email) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (cartItems.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Your cart is empty. Please add items before checkout.",
        variant: "destructive",
      });
      return;
    }

    createOrderMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading checkout...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <Card className="text-center py-12">
            <CardContent>
              <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Your cart is empty</h3>
              <p className="text-muted-foreground mb-6">
                Add some items to your cart before proceeding to checkout.
              </p>
              <Button onClick={() => setLocation("/products")} data-testid="shop-now-button">
                Shop Now
              </Button>
            </CardContent>
          </Card>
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
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setLocation("/cart")}
            data-testid="back-to-cart"
          >
            <ArrowLeft className="mr-2" size={16} />
            Back to Cart
          </Button>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Shield className="text-primary" size={32} />
              Secure Checkout
            </h1>
            <p className="text-muted-foreground">
              Complete your order with Square's secure payment system
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Address */}
            <Card className="led-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package size={20} />
                  Shipping Address
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="shipping-firstName">First Name *</Label>
                    <Input
                      id="shipping-firstName"
                      value={shippingAddress.firstName}
                      onChange={(e) => handleShippingChange("firstName", e.target.value)}
                      required
                      data-testid="shipping-first-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="shipping-lastName">Last Name *</Label>
                    <Input
                      id="shipping-lastName"
                      value={shippingAddress.lastName}
                      onChange={(e) => handleShippingChange("lastName", e.target.value)}
                      required
                      data-testid="shipping-last-name"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="shipping-address">Address *</Label>
                  <Input
                    id="shipping-address"
                    value={shippingAddress.address}
                    onChange={(e) => handleShippingChange("address", e.target.value)}
                    required
                    data-testid="shipping-address"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="shipping-city">City *</Label>
                    <Input
                      id="shipping-city"
                      value={shippingAddress.city}
                      onChange={(e) => handleShippingChange("city", e.target.value)}
                      required
                      data-testid="shipping-city"
                    />
                  </div>
                  <div>
                    <Label htmlFor="shipping-state">State *</Label>
                    <Input
                      id="shipping-state"
                      value={shippingAddress.state}
                      onChange={(e) => handleShippingChange("state", e.target.value)}
                      required
                      data-testid="shipping-state"
                    />
                  </div>
                  <div>
                    <Label htmlFor="shipping-postcode">Postcode *</Label>
                    <Input
                      id="shipping-postcode"
                      value={shippingAddress.postcode}
                      onChange={(e) => handleShippingChange("postcode", e.target.value)}
                      required
                      data-testid="shipping-postcode"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="shipping-phone">Phone</Label>
                  <Input
                    id="shipping-phone"
                    type="tel"
                    value={shippingAddress.phone}
                    onChange={(e) => handleShippingChange("phone", e.target.value)}
                    data-testid="shipping-phone"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Billing Address */}
            <Card className="led-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard size={20} />
                  Billing Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="billing-email">Email Address *</Label>
                  <Input
                    id="billing-email"
                    type="email"
                    value={billingAddress.email}
                    onChange={(e) => handleBillingChange("email", e.target.value)}
                    required
                    data-testid="billing-email"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="same-as-shipping"
                    checked={sameAsShipping}
                    onChange={(e) => setSameAsShipping(e.target.checked)}
                    className="rounded border-border"
                    data-testid="same-as-shipping-checkbox"
                  />
                  <Label htmlFor="same-as-shipping">
                    Billing address is the same as shipping address
                  </Label>
                </div>

                {!sameAsShipping && (
                  <div className="space-y-4 pt-4 border-t border-border">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="billing-firstName">First Name *</Label>
                        <Input
                          id="billing-firstName"
                          value={billingAddress.firstName}
                          onChange={(e) => handleBillingChange("firstName", e.target.value)}
                          required={!sameAsShipping}
                          data-testid="billing-first-name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="billing-lastName">Last Name *</Label>
                        <Input
                          id="billing-lastName"
                          value={billingAddress.lastName}
                          onChange={(e) => handleBillingChange("lastName", e.target.value)}
                          required={!sameAsShipping}
                          data-testid="billing-last-name"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="billing-address">Address *</Label>
                      <Input
                        id="billing-address"
                        value={billingAddress.address}
                        onChange={(e) => handleBillingChange("address", e.target.value)}
                        required={!sameAsShipping}
                        data-testid="billing-address"
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="billing-city">City *</Label>
                        <Input
                          id="billing-city"
                          value={billingAddress.city}
                          onChange={(e) => handleBillingChange("city", e.target.value)}
                          required={!sameAsShipping}
                          data-testid="billing-city"
                        />
                      </div>
                      <div>
                        <Label htmlFor="billing-state">State *</Label>
                        <Input
                          id="billing-state"
                          value={billingAddress.state}
                          onChange={(e) => handleBillingChange("state", e.target.value)}
                          required={!sameAsShipping}
                          data-testid="billing-state"
                        />
                      </div>
                      <div>
                        <Label htmlFor="billing-postcode">Postcode *</Label>
                        <Input
                          id="billing-postcode"
                          value={billingAddress.postcode}
                          onChange={(e) => handleBillingChange("postcode", e.target.value)}
                          required={!sameAsShipping}
                          data-testid="billing-postcode"
                        />
                      </div>
                    </div>
                  </div>
                )}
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
                {/* Cart Items */}
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {cartItems.map((item) => {
                    const price = item.unitPrice || item.product?.price || "0";
                    const isLEDStrip = item.product?.kind === 'led_strip';
                    const config = item.config as any;
                    
                    return (
                      <div key={item.id} className="text-sm">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-medium" data-testid={`checkout-item-${item.id}`}>
                              {item.product?.name}
                            </p>
                            {isLEDStrip && config && (
                              <p className="text-xs text-muted-foreground">
                                {(config.lengthMm / 1000).toFixed(2)}m length
                                {config.tailWireMm > 0 && ` + ${config.tailWireMm}mm tail`}
                              </p>
                            )}
                            {item.label && (
                              <p className="text-xs text-primary">
                                Installation: {item.label}
                              </p>
                            )}
                            <p className="text-muted-foreground">
                              Qty: {item.quantity} × ${price}
                            </p>
                          </div>
                          <span className="font-medium">
                            ${(parseFloat(price) * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Power Supply Recommendations */}
                {powerRecommendations.length > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Zap className="h-4 w-4" />
                        Recommended Power Supplies
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Based on your LED strip selections, we recommend these power supplies:
                      </p>
                      <div className="space-y-2">
                        {powerRecommendations.map((rec: any) => (
                          <div key={rec.product.id} className="border rounded-lg p-3">
                            <div className="flex items-start gap-3">
                              <Checkbox
                                checked={selectedPSUs.has(rec.product.id)}
                                onCheckedChange={() => togglePSU(rec.product.id)}
                                data-testid={`psu-checkbox-${rec.product.id}`}
                              />
                              <div className="flex-1 space-y-1">
                                <div className="flex items-center justify-between">
                                  <p className="font-medium text-sm">{rec.product.name}</p>
                                  <span className="text-sm font-medium">${rec.product.price}</span>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <Badge variant="secondary" className="text-xs">
                                    {rec.voltage}V
                                  </Badge>
                                  <span>{rec.requiredWatts}W needed</span>
                                  <span>•</span>
                                  <span>{rec.product.attributes?.watts}W capacity</span>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  SKU: {rec.product.sku}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <Separator />

                {/* Totals */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Cart Subtotal:</span>
                    <span data-testid="checkout-subtotal">${subtotal.toFixed(2)}</span>
                  </div>
                  
                  {psuTotal > 0 && (
                    <div className="flex justify-between">
                      <span>Power Supplies:</span>
                      <span data-testid="checkout-psu-total">${psuTotal.toFixed(2)}</span>
                    </div>
                  )}
                  
                  <div className="flex justify-between font-medium">
                    <span>Subtotal:</span>
                    <span data-testid="checkout-final-subtotal">${finalSubtotal.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span>Tax (10%):</span>
                    <span data-testid="checkout-tax">${tax.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span>Shipping:</span>
                    <span data-testid="checkout-shipping">
                      {shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`}
                    </span>
                  </div>
                  
                  {shipping === 0 && (
                    <div className="text-sm text-primary">
                      🎉 Free shipping on orders over $100!
                    </div>
                  )}
                </div>

                <Separator />
                
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span className="text-primary" data-testid="checkout-total">
                    ${total.toFixed(2)}
                  </span>
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full glow-effect" 
                  size="lg"
                  disabled={createOrderMutation.isPending}
                  data-testid="place-order-button"
                >
                  <Lock className="mr-2" size={20} />
                  {createOrderMutation.isPending ? "Processing..." : "Place Order"}
                </Button>
                
                <div className="space-y-2 text-xs text-center text-muted-foreground">
                  <p className="flex items-center justify-center gap-1">
                    <Shield size={12} />
                    Secure payment powered by Square
                  </p>
                  <p>Your payment information is encrypted and secure</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </form>
      </main>

      <Footer />
    </div>
  );
}
