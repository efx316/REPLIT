import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Heart, ShoppingBag, ArrowLeft } from "lucide-react";

interface Product {
  id: string;
  name: string;
  description?: string;
  sku?: string;
  price: string;
  imageUrl?: string;
  isActive?: boolean;
  specifications?: Record<string, any>;
}

interface WishlistItem {
  id: string;
  productId: string;
  userId: string;
  createdAt: string;
  product: Product;
}

export default function Wishlist() {
  const { data: wishlistItems = [], isLoading, error } = useQuery<WishlistItem[]>({
    queryKey: ["/api/wishlist"],
    retry: false,
  });

  // Check if user is not authenticated
  const isUnauthorized = error && (error as any).status === 401;

  if (isUnauthorized) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        
        <main className="container mx-auto px-4 py-16">
          <div className="max-w-2xl mx-auto text-center">
            <Heart className="mx-auto mb-6 text-muted-foreground" size={64} />
            <h1 className="text-3xl font-bold mb-4">Sign In to View Your Wishlist</h1>
            <p className="text-muted-foreground mb-8">
              Save your favorite products and access them anytime by signing in to your account.
            </p>
            <div className="flex gap-4 justify-center">
              <Button asChild>
                <a href="/api/login">Sign In</a>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/products">
                  <ShoppingBag className="mr-2" size={16} />
                  Browse Products
                </Link>
              </Button>
            </div>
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
          <Link href="/products">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="mr-2" size={16} />
              Back to Products
            </Button>
          </Link>
          
          <div className="flex items-center gap-3 mb-2">
            <Heart className="text-primary" size={32} />
            <h1 className="text-3xl font-bold">My Wishlist</h1>
          </div>
          <p className="text-muted-foreground">
            Your saved products - {wishlistItems.length} {wishlistItems.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading your wishlist...</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && wishlistItems.length === 0 && (
          <div className="text-center py-16">
            <Heart className="mx-auto mb-6 text-muted-foreground" size={64} />
            <h2 className="text-2xl font-semibold mb-2">Your Wishlist is Empty</h2>
            <p className="text-muted-foreground mb-8">
              Start adding products you love to your wishlist
            </p>
            <Button asChild>
              <Link href="/products">
                <ShoppingBag className="mr-2" size={16} />
                Browse Products
              </Link>
            </Button>
          </div>
        )}

        {/* Wishlist Grid */}
        {!isLoading && wishlistItems.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {wishlistItems.map((item) => (
              <ProductCard
                key={item.id}
                product={item.product}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
