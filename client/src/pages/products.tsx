import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Filter, Grid, List } from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

interface Product {
  id: string;
  name: string;
  description?: string;
  sku?: string;
  price: string;
  imageUrl?: string;
  isActive?: boolean;
}

export default function Products() {
  const [location] = useLocation();
  
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  
  // Read search query from URL params
  const getSearchFromUrl = () => {
    const params = new URLSearchParams(window.location.search);
    return params.get('search') || '';
  };
  
  const [searchQuery, setSearchQuery] = useState(() => getSearchFromUrl());
  
  // Update search query when URL changes
  useEffect(() => {
    const handleUrlChange = () => {
      const searchFromUrl = getSearchFromUrl();
      setSearchQuery(searchFromUrl);
    };
    
    // Listen for custom search event from header
    const handleProductSearch = () => {
      handleUrlChange();
    };
    
    // Initial call on mount or location change
    handleUrlChange();
    
    // Listen for popstate events (browser back/forward)
    window.addEventListener('popstate', handleUrlChange);
    
    // Listen for custom product search event from header
    window.addEventListener('productsearch', handleProductSearch);
    
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('productsearch', handleProductSearch);
    };
  }, [location]);

  // Fetch categories
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
    retry: false,
  });

  // Fetch products with filters
  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: [`/api/products?categoryId=${selectedCategory}&search=${searchQuery || ""}`],
    retry: false,
  });

  // Products are already filtered by the server
  const filteredProducts = products;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">LED Products & Components</h1>
          <p className="text-muted-foreground">
            Professional-grade LED solutions for contractors and electrical professionals.
          </p>
        </div>

        {/* Filters and Search */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            {/* Search */}
            <div className="relative flex-1 md:max-w-[60%]">
              <Search className="absolute left-3 top-3 text-muted-foreground" size={16} />
              <Input
                type="search"
                placeholder="Search products, SKUs, descriptions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="product-search-input"
              />
            </div>

            {/* Category Filter */}
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full md:flex-1" data-testid="category-filter">
                <Filter className="mr-2" size={16} />
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* View Mode Toggle */}
            <div className="flex gap-1 bg-muted p-1 rounded-lg">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                data-testid="grid-view-button"
              >
                <Grid size={16} />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                data-testid="list-view-button"
              >
                <List size={16} />
              </Button>
            </div>
          </div>

          {/* Results Count */}
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground" data-testid="results-count">
              {filteredProducts.length} products found
            </p>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading products...</p>
          </div>
        )}

        {/* No Results */}
        {!isLoading && filteredProducts.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No products found</h3>
              <p className="text-muted-foreground mb-4">
                Try adjusting your search terms or category filter.
              </p>
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("");
                }}
                data-testid="clear-filters-button"
              >
                Clear Filters
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Products Grid/List */}
        {!isLoading && filteredProducts.length > 0 && (
          <div className={
            viewMode === "grid" 
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" 
              : "space-y-4"
          }>
            {filteredProducts.map((product) => (
              <ProductCard 
                key={product.id} 
                product={product} 
                variant={viewMode}
              />
            ))}
          </div>
        )}

        {/* Load More Button (if needed for pagination) */}
        {!isLoading && filteredProducts.length > 0 && filteredProducts.length >= 20 && (
          <div className="text-center mt-8">
            <Button variant="outline" data-testid="load-more-button">
              Load More Products
            </Button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
