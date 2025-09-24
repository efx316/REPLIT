import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { Package, TrendingUp, Star, Clock } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch featured products
  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
    retry: false,
  });

  // Fetch user's recent orders
  const { data: orders = [] } = useQuery({
    queryKey: ["/api/orders"],
    retry: false,
  });

  const featuredProducts = products.slice(0, 6);
  const recentOrders = orders.slice(0, 3);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                Welcome back, {user?.firstName || user?.email}!
              </h1>
              <p className="text-muted-foreground">
                Discover the latest LED solutions and manage your electrical projects.
              </p>
            </div>
            <div className="flex gap-2 mt-4 md:mt-0">
              <Link href="/products">
                <Button data-testid="browse-products-button">
                  <Package className="mr-2" size={16} />
                  Browse Products
                </Button>
              </Link>
              <Link href="/orders">
                <Button variant="outline" data-testid="view-orders-button">
                  <Clock className="mr-2" size={16} />
                  View Orders
                </Button>
              </Link>
            </div>
          </div>

          {/* Search */}
          <div className="relative max-w-md">
            <Input
              type="search"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="product-search-input"
            />
            <Package className="absolute left-3 top-3 text-muted-foreground" size={16} />
          </div>
        </div>

        {/* Dashboard Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Recent Orders</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="orders-count">
                {orders.length}
              </div>
              <p className="text-xs text-muted-foreground">
                Active orders in system
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="total-spent">
                ${orders.reduce((sum, order) => sum + parseFloat(order.total || "0"), 0).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">
                Lifetime purchases
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Member Since</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="member-since">
                {user?.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear()}
              </div>
              <p className="text-xs text-muted-foreground">
                Professional customer
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Orders */}
        {recentOrders.length > 0 && (
          <div className="mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Recent Orders</h2>
              <Link href="/orders">
                <Button variant="outline" size="sm" data-testid="view-all-orders-button">
                  View All
                </Button>
              </Link>
            </div>
            <div className="space-y-4">
              {recentOrders.map((order) => (
                <Card key={order.id} className="led-border">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold" data-testid={`order-number-${order.id}`}>
                          Order {order.orderNumber}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                        <p className="text-sm">
                          {order.orderItems?.length || 0} items • ${order.total}
                        </p>
                      </div>
                      <Badge 
                        variant={order.status === "completed" ? "default" : "secondary"}
                        data-testid={`order-status-${order.id}`}
                      >
                        {order.status}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Featured Products */}
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Featured Products</h2>
            <Link href="/products">
              <Button variant="outline" data-testid="view-all-products-button">
                View All Products
              </Button>
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
