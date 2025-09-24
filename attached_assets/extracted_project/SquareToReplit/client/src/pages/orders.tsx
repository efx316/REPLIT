import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { Package, Search, Calendar, DollarSign, Truck, CheckCircle, Clock, AlertCircle } from "lucide-react";

export default function Orders() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch user's orders
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["/api/orders"],
    retry: false,
  });

  const filteredOrders = orders.filter((order) =>
    order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return <CheckCircle className="text-green-500" size={16} />;
      case "shipped":
        return <Truck className="text-blue-500" size={16} />;
      case "processing":
        return <Clock className="text-yellow-500" size={16} />;
      case "pending":
        return <AlertCircle className="text-orange-500" size={16} />;
      default:
        return <Package className="text-muted-foreground" size={16} />;
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "default";
      case "shipped":
        return "secondary";
      case "processing":
        return "outline";
      default:
        return "secondary";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading orders...</p>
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Package size={32} />
            Your Orders
          </h1>
          <p className="text-muted-foreground">
            Track and manage your LED component orders
          </p>
        </div>

        {/* Search and Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          {/* Search */}
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-3 text-muted-foreground" size={16} />
              <Input
                type="search"
                placeholder="Search by order number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="order-search-input"
              />
            </div>
          </div>

          {/* Quick Stats */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Package className="text-primary" size={20} />
                <div>
                  <p className="text-sm text-muted-foreground">Total Orders</p>
                  <p className="font-bold" data-testid="total-orders-count">
                    {orders.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <DollarSign className="text-primary" size={20} />
                <div>
                  <p className="text-sm text-muted-foreground">Total Spent</p>
                  <p className="font-bold" data-testid="total-spent-amount">
                    ${orders.reduce((sum, order) => sum + parseFloat(order.total || "0"), 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">
                {searchQuery ? "No orders found" : "No orders yet"}
              </h3>
              <p className="text-muted-foreground mb-6">
                {searchQuery 
                  ? "Try adjusting your search terms." 
                  : "Start shopping for LED components and electrical supplies to see your orders here."
                }
              </p>
              {!searchQuery && (
                <Button 
                  onClick={() => window.location.href = "/products"}
                  data-testid="start-shopping-button"
                >
                  Start Shopping
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {filteredOrders.map((order) => (
              <Card key={order.id} className="led-border">
                <CardHeader>
                  <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {getStatusIcon(order.status)}
                        <span data-testid={`order-number-${order.id}`}>
                          Order {order.orderNumber}
                        </span>
                      </CardTitle>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar size={14} />
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Package size={14} />
                          {order.orderItems?.length || 0} items
                        </span>
                        <span className="flex items-center gap-1">
                          <DollarSign size={14} />
                          ${order.total}
                        </span>
                      </div>
                    </div>
                    <Badge 
                      variant={getStatusVariant(order.status)}
                      data-testid={`order-status-${order.id}`}
                    >
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </Badge>
                  </div>
                </CardHeader>
                
                <CardContent>
                  {/* Order Items */}
                  {order.orderItems && order.orderItems.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium">Order Items</h4>
                      <div className="space-y-2">
                        {order.orderItems.map((item, index) => (
                          <div key={index} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 bg-secondary rounded-md flex items-center justify-center">
                                <Package className="text-secondary-foreground" size={20} />
                              </div>
                              <div>
                                <p className="font-medium" data-testid={`item-name-${order.id}-${index}`}>
                                  {item.product?.name || "Product"}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Qty: {item.quantity} × ${item.price}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">
                                ${(parseFloat(item.price) * item.quantity).toFixed(2)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Order Summary */}
                  <Separator className="my-4" />
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal:</span>
                      <span>${order.subtotal}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Tax:</span>
                      <span>${order.tax}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Shipping:</span>
                      <span>{parseFloat(order.shipping || "0") === 0 ? "FREE" : `$${order.shipping}`}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold">
                      <span>Total:</span>
                      <span className="text-primary" data-testid={`order-total-${order.id}`}>
                        ${order.total}
                      </span>
                    </div>
                  </div>

                  {/* Shipping Address */}
                  {order.shippingAddress && (
                    <div className="mt-4 p-3 bg-muted rounded-lg">
                      <h5 className="font-medium mb-2">Shipping Address</h5>
                      <div className="text-sm text-muted-foreground">
                        <p>{order.shippingAddress.firstName} {order.shippingAddress.lastName}</p>
                        <p>{order.shippingAddress.address}</p>
                        <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postcode}</p>
                        {order.shippingAddress.phone && <p>Phone: {order.shippingAddress.phone}</p>}
                      </div>
                    </div>
                  )}

                  {/* Order Actions */}
                  <div className="flex gap-2 mt-4">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        // In a real app, this would open order details or tracking
                        alert(`Tracking order ${order.orderNumber}`);
                      }}
                      data-testid={`track-order-${order.id}`}
                    >
                      <Truck className="mr-2" size={14} />
                      Track Order
                    </Button>
                    
                    {order.status === "completed" && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          // In a real app, this would allow reordering
                          alert("Reorder functionality would be implemented here");
                        }}
                        data-testid={`reorder-${order.id}`}
                      >
                        <Package className="mr-2" size={14} />
                        Reorder
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
