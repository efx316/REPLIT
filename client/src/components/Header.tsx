import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useWishlist } from "@/contexts/WishlistContext";
import type { User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, useLocation } from "wouter";
import { 
  Search, 
  ShoppingCart, 
  User as UserIcon, 
  Menu, 
  Package,
  Settings,
  LogOut,
  Shield,
  Heart
} from "lucide-react";

export default function Header() {
  const [location, setLocation] = useLocation();
  const { user, isLoading } = useAuth() as { user: User | null; isLoading: boolean; isAuthenticated: boolean };
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Fetch cart items count
  const { data: cartItems = [] } = useQuery({
    queryKey: ["/api/cart"],
    retry: false,
  });

  const cartItemCount = Array.isArray(cartItems) ? cartItems.reduce((sum: number, item: any) => sum + (item.quantity || 0), 0) : 0;

  // Get wishlist items
  const { wishlistItems } = useWishlist();
  const wishlistItemCount = wishlistItems.length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to products page with search query using wouter
      setLocation(`/products?search=${encodeURIComponent(searchQuery)}`);
      // Dispatch custom event to notify products page of search
      window.dispatchEvent(new CustomEvent('productsearch', { 
        detail: { search: searchQuery.trim() } 
      }));
      // Clear the search input after navigation
      setSearchQuery("");
    }
  };

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const isActive = (path: string) => location === path;

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Company Name */}
          <Link href="/">
            <div className="flex items-center space-x-2 sm:space-x-3 hover:opacity-80 transition-opacity cursor-pointer">
              <div className="w-10 h-10 sm:w-12 sm:h-12 relative overflow-hidden rounded-lg glow-effect fade-logo flex-shrink-0">
                <img 
                  src="/handlogo.png" 
                  alt="Electronic FX Logo" 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg sm:text-xl font-bold text-foreground whitespace-nowrap">Electronic FX</h1>
                <p className="text-xs text-muted-foreground whitespace-nowrap">Professional LED Solutions</p>
              </div>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex space-x-8">
            <Link 
              href="/"
              className={`transition-colors ${
                isActive("/") 
                  ? "text-primary font-medium" 
                  : "text-muted-foreground hover:text-primary"
              }`} 
              data-testid="nav-home"
            >
              Home
            </Link>
            <Link 
              href="/products"
              className={`transition-colors ${
                isActive("/products") 
                  ? "text-primary font-medium" 
                  : "text-muted-foreground hover:text-primary"
              }`} 
              data-testid="nav-products"
            >
              Products
            </Link>
            <Link 
              href="/orders"
              className={`transition-colors ${
                isActive("/orders") 
                  ? "text-primary font-medium" 
                  : "text-muted-foreground hover:text-primary"
              }`} 
              data-testid="nav-orders"
            >
              Orders
            </Link>
            {user && (
              <Link 
                href="/dashboard"
                className={`transition-colors ${
                  isActive("/dashboard") 
                    ? "text-primary font-medium" 
                    : "text-muted-foreground hover:text-primary"
                }`} 
                data-testid="nav-dashboard"
              >
                Dashboard
              </Link>
            )}
            {user?.isAdmin && (
              <Link 
                href="/admin"
                className={`transition-colors ${
                  isActive("/admin") 
                    ? "text-primary font-medium" 
                    : "text-muted-foreground hover:text-primary"
                }`} 
                data-testid="nav-admin"
              >
                Admin
              </Link>
            )}
          </nav>

          {/* User Actions */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Search */}
            <div className="hidden lg:block relative">
              <form onSubmit={handleSearch}>
                <Input
                  type="search"
                  placeholder="Search products..."
                  className="bg-muted border border-border rounded-md py-2 pl-10 pr-4 text-sm w-48 xl:w-64"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="header-search-input"
                />
                <Search className="absolute left-3 top-3 text-muted-foreground text-sm" size={16} />
              </form>
            </div>

            {/* Authentication */}
            {isLoading ? (
              // Loading placeholder to prevent flicker
              <div className="w-20 h-9 bg-muted rounded animate-pulse" />
            ) : user ? (
              // Authenticated User Dropdown
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    className="flex items-center space-x-2 text-muted-foreground hover:text-primary"
                    data-testid="user-menu-trigger"
                  >
                    <UserIcon size={18} />
                    <span className="hidden sm:inline text-sm">
                      {user.firstName || user.email?.split('@')[0] || "User"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5 text-sm">
                    <p className="font-medium">{user.firstName || "User"} {user.lastName || ""}</p>
                    <p className="text-muted-foreground text-xs">{user.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/orders" className="flex items-center cursor-pointer w-full" data-testid="user-menu-orders">
                      <Package className="mr-2" size={16} />
                      My Orders
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/wishlist" className="flex items-center cursor-pointer w-full" data-testid="user-menu-wishlist">
                      <Heart className="mr-2" size={16} />
                      My Wishlist
                    </Link>
                  </DropdownMenuItem>
                  {user.isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link href="/admin" className="flex items-center cursor-pointer w-full" data-testid="user-menu-admin">
                        <Shield className="mr-2" size={16} />
                        Admin Panel
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} data-testid="user-menu-logout">
                    <LogOut className="mr-2" size={16} />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              // Sign In Button for Unauthenticated Users
              <Button 
                asChild
                variant="default"
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                data-testid="sign-in-button"
              >
                <a href="/api/login" className="flex items-center space-x-2">
                  <UserIcon size={18} />
                  <span className="text-sm">Sign In</span>
                </a>
              </Button>
            )}

            {/* Wishlist */}
            <Button 
              asChild
              variant="ghost"
              className="flex items-center space-x-2 text-muted-foreground hover:text-primary relative"
            >
              <Link href="/wishlist" data-testid="wishlist-button">
                <div className="relative">
                  <Heart size={18} />
                  {wishlistItemCount > 0 && (
                    <Badge 
                      className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium"
                      data-testid="wishlist-item-count"
                    >
                      {wishlistItemCount > 99 ? "99+" : wishlistItemCount}
                    </Badge>
                  )}
                </div>
                <span className="hidden sm:inline text-sm">Wishlist</span>
              </Link>
            </Button>

            {/* Shopping Cart */}
            <Button 
              asChild
              variant="ghost"
              className="flex items-center space-x-2 text-muted-foreground hover:text-primary glow-effect relative"
            >
              <Link href="/cart" data-testid="cart-button">
                <div className="relative">
                  <ShoppingCart size={18} />
                  {cartItemCount > 0 && (
                    <Badge 
                      className="absolute -top-2 -right-2 shopping-cart-badge text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium"
                      data-testid="cart-item-count"
                    >
                      {cartItemCount > 99 ? "99+" : cartItemCount}
                    </Badge>
                  )}
                </div>
                <span className="hidden sm:inline text-sm">Cart</span>
              </Link>
            </Button>

            {/* Mobile Menu */}
            <Button 
              variant="ghost" 
              size="icon"
              className="md:hidden text-muted-foreground hover:text-primary"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              data-testid="mobile-menu-toggle"
            >
              <Menu size={20} />
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border py-4">
            <nav className="space-y-4">
              {/* Mobile Search */}
              <form onSubmit={handleSearch} className="relative">
                <Input
                  type="search"
                  placeholder="Search products..."
                  className="bg-muted border border-border rounded-md py-2 pl-10 pr-4 text-sm w-full"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="mobile-search-input"
                />
                <Search className="absolute left-3 top-3 text-muted-foreground text-sm" size={16} />
              </form>

              {/* Mobile Navigation Links */}
              <div className="space-y-2">
                <Link 
                  href="/"
                  className={`block px-3 py-2 rounded-md transition-colors ${
                    isActive("/") 
                      ? "bg-primary text-primary-foreground" 
                      : "text-muted-foreground hover:text-primary hover:bg-muted"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  data-testid="mobile-nav-home"
                >
                  Home
                </Link>
                <Link 
                  href="/products"
                  className={`block px-3 py-2 rounded-md transition-colors ${
                    isActive("/products") 
                      ? "bg-primary text-primary-foreground" 
                      : "text-muted-foreground hover:text-primary hover:bg-muted"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  data-testid="mobile-nav-products"
                >
                  Products
                </Link>
                <Link 
                  href="/orders"
                  className={`block px-3 py-2 rounded-md transition-colors ${
                    isActive("/orders") 
                      ? "bg-primary text-primary-foreground" 
                      : "text-muted-foreground hover:text-primary hover:bg-muted"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  data-testid="mobile-nav-orders"
                >
                  Orders
                </Link>
                {user && (
                  <Link 
                    href="/dashboard"
                    className={`block px-3 py-2 rounded-md transition-colors ${
                      isActive("/dashboard") 
                        ? "bg-primary text-primary-foreground" 
                        : "text-muted-foreground hover:text-primary hover:bg-muted"
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    data-testid="mobile-nav-dashboard"
                  >
                    Dashboard
                  </Link>
                )}
                {user?.isAdmin && (
                  <Link 
                    href="/admin"
                    className={`block px-3 py-2 rounded-md transition-colors ${
                      isActive("/admin") 
                        ? "bg-primary text-primary-foreground" 
                        : "text-muted-foreground hover:text-primary hover:bg-muted"
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    data-testid="mobile-nav-admin"
                  >
                    Admin Panel
                  </Link>
                )}
                
                {/* Mobile Authentication */}
                {user ? (
                  <button 
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="block w-full text-left px-3 py-2 rounded-md transition-colors text-muted-foreground hover:text-primary hover:bg-muted"
                    data-testid="mobile-sign-out"
                  >
                    Sign Out
                  </button>
                ) : (
                  <a 
                    href="/api/login"
                    className="block px-3 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-center"
                    data-testid="mobile-sign-in"
                  >
                    Sign In
                  </a>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
      
      {/* Rainbow LED Strip Accent */}
      <div className="rainbow-led-strip"></div>
    </header>
  );
}
