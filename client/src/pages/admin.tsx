import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Shield, 
  Package, 
  Plus, 
  Edit, 
  Trash2, 
  TrendingUp, 
  DollarSign, 
  Users, 
  ShoppingCart,
  Eye,
  EyeOff,
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
  Search
} from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import ImportTab from "@/components/ImportTab";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

// Types for admin interface
interface Product {
  id: string;
  name: string;
  description?: string;
  extendedDescription?: string;
  sku: string;
  price: string;
  categoryId?: string;
  imageUrl?: string;
  images?: string[];
  specifications?: Record<string, string | number | string[]>;
  downloads?: Array<{title: string; url: string; type: string}>;
  relatedProducts?: Record<string, Array<{productId: string; title: string; url?: string}>>;
  shippingInfo?: string;
  isActive: boolean;
}

interface Category {
  id: string;
  name: string;
  description?: string;
  slug: string;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  total: string;
  createdAt: string;
  user?: { email: string };
  orderItems?: any[];
}

interface ProductFormProps {
  categories: Category[];
  onClose: () => void;
  onSuccess: () => void;
  product?: Product | null;
}

interface BulkEditFormProps {
  categories: Category[];
  selectedProductIds: string[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function Admin() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");

  // Admin bootstrap mutation for development
  const adminBootstrapMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/make-self-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });
      
      if (!response.ok) {
        let error;
        try {
          error = await response.json();
        } catch {
          error = { message: `HTTP ${response.status}: ${response.statusText}` };
        }
        
        // Handle unauthorized like other mutations
        if (response.status === 401 || response.status === 403) {
          toast({
            title: "Unauthorized",
            description: "You are logged out. Logging in again...",
            variant: "destructive",
          });
          setTimeout(() => {
            window.location.href = "/api/login";
          }, 500);
          throw new Error("Unauthorized");
        }
        
        throw new Error(error.message || 'Failed to grant admin access');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Admin access granted! Updating...",
      });
      // Refetch user data instead of full page reload
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to grant admin access",
        variant: "destructive",
      });
    },
  });

  // Redirect if not admin  
  if (!(user as any)?.isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <Card className="text-center py-12">
            <CardContent>
              <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Access Denied</h3>
              <p className="text-muted-foreground mb-4">
                You don't have permission to access the admin panel.
              </p>
              
              {/* Development admin bootstrap button - only show in dev */}
              {import.meta.env.DEV && (
                <div className="mt-6">
                  <Button 
                    onClick={() => adminBootstrapMutation.mutate()}
                    disabled={adminBootstrapMutation.isPending}
                    className="bg-orange-500 hover:bg-orange-600"
                  >
                    {adminBootstrapMutation.isPending ? "Granting Admin Access..." : "Make Me Admin (Dev Only)"}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    This button only works in development mode
                  </p>
                </div>
              )}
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Shield className="text-primary" size={32} />
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground">
            Manage products, orders, and store settings
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview" data-testid="overview-tab">Overview</TabsTrigger>
            <TabsTrigger value="products" data-testid="products-tab">Products</TabsTrigger>
            <TabsTrigger value="orders" data-testid="orders-tab">Orders</TabsTrigger>
            <TabsTrigger value="categories" data-testid="categories-tab">Categories</TabsTrigger>
            <TabsTrigger value="import" data-testid="import-tab">Import</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <OverviewTab />
          </TabsContent>

          <TabsContent value="products">
            <ProductsTab />
          </TabsContent>

          <TabsContent value="orders">
            <OrdersTab />
          </TabsContent>

          <TabsContent value="categories">
            <CategoriesTab />
          </TabsContent>
          
          <TabsContent value="import">
            <ImportTab />
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}

function OverviewTab() {
  const { data: orders = [] } = useQuery({
    queryKey: ["/api/orders"],
    retry: false,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
    retry: false,
  });

  const totalRevenue = orders.reduce((sum, order) => sum + parseFloat(order.total || "0"), 0);
  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="led-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <ShoppingCart className="text-primary" size={24} />
              <div>
                <p className="text-sm text-muted-foreground">Total Orders</p>
                <p className="text-2xl font-bold" data-testid="admin-total-orders">
                  {orders.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="led-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <DollarSign className="text-primary" size={24} />
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold" data-testid="admin-total-revenue">
                  ${totalRevenue.toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="led-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <Package className="text-primary" size={24} />
              <div>
                <p className="text-sm text-muted-foreground">Total Products</p>
                <p className="text-2xl font-bold" data-testid="admin-total-products">
                  {products.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="led-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-primary" size={24} />
              <div>
                <p className="text-sm text-muted-foreground">Avg Order Value</p>
                <p className="text-2xl font-bold" data-testid="admin-avg-order-value">
                  ${orders.length > 0 ? (totalRevenue / orders.length).toFixed(2) : "0.00"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card className="led-border">
        <CardHeader>
          <CardTitle>Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No orders yet</p>
          ) : (
            <div className="space-y-4">
              {recentOrders.map((order) => (
                <div key={order.id} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                  <div>
                    <p className="font-medium" data-testid={`recent-order-${order.id}`}>
                      {order.orderNumber}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString()} • {order.orderItems?.length || 0} items
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={order.status === "completed" ? "default" : "secondary"}>
                      {order.status}
                    </Badge>
                    <span className="font-bold text-primary">${order.total}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ProductsTab() {
  const { toast } = useToast();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [showBulkEdit, setShowBulkEdit] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    retry: false,
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
    retry: false,
  });

  // Filter products based on search query
  const filteredProducts = products.filter(product => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      product.name?.toLowerCase().includes(query) ||
      product.sku?.toLowerCase().includes(query) ||
      product.description?.toLowerCase().includes(query)
    );
  });

  const toggleProductSelection = (productId: string) => {
    setSelectedProducts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(productId)) {
        newSet.delete(productId);
      } else {
        newSet.add(productId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    // Check if all filtered products are currently selected
    const allFilteredSelected = filteredProducts.every(p => selectedProducts.has(p.id));
    
    if (allFilteredSelected) {
      // Deselect all filtered products
      setSelectedProducts(prev => {
        const newSet = new Set(prev);
        filteredProducts.forEach(p => newSet.delete(p.id));
        return newSet;
      });
    } else {
      // Select all filtered products (while keeping existing selections)
      setSelectedProducts(prev => {
        const newSet = new Set(prev);
        filteredProducts.forEach(p => newSet.add(p.id));
        return newSet;
      });
    }
  };

  const clearSelection = () => {
    setSelectedProducts(new Set());
    setShowBulkEdit(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Products Management</h2>
        <div className="flex gap-2">
          {selectedProducts.size > 0 && (
            <Button 
              onClick={() => setShowBulkEdit(true)}
              variant="secondary"
              data-testid="bulk-edit-button"
            >
              <Edit className="mr-2" size={16} />
              Bulk Edit ({selectedProducts.size})
            </Button>
          )}
          <Button 
            onClick={() => setShowAddForm(true)}
            data-testid="add-product-button"
          >
            <Plus className="mr-2" size={16} />
            Add Product
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Input
          type="search"
          placeholder="Search products by name, SKU, or description..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="admin-product-search"
        />
        <Search className="absolute left-3 top-3 text-muted-foreground" size={16} />
      </div>

      {showAddForm && (
        <ProductForm 
          categories={categories}
          onClose={() => setShowAddForm(false)}
          onSuccess={() => {
            setShowAddForm(false);
            queryClient.invalidateQueries({ queryKey: ["/api/products"] });
          }}
        />
      )}

      {editingProduct && (
        <ProductForm 
          categories={categories}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSuccess={() => {
            setEditingProduct(null);
            queryClient.invalidateQueries({ queryKey: ["/api/products"] });
          }}
        />
      )}

      {showBulkEdit && (
        <BulkEditForm
          categories={categories}
          selectedProductIds={Array.from(selectedProducts)}
          onClose={clearSelection}
          onSuccess={() => {
            clearSelection();
            queryClient.invalidateQueries({ queryKey: ["/api/products"] });
          }}
        />
      )}

      {filteredProducts.length > 0 && (
        <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
          <input
            type="checkbox"
            checked={filteredProducts.length > 0 && filteredProducts.every(p => selectedProducts.has(p.id))}
            onChange={toggleSelectAll}
            className="w-4 h-4 cursor-pointer"
            data-testid="select-all-checkbox"
          />
          <label className="text-sm font-medium cursor-pointer" onClick={toggleSelectAll}>
            Select All ({filteredProducts.length} {searchQuery ? 'filtered' : ''} products)
          </label>
          {selectedProducts.size > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={clearSelection}
              className="ml-auto"
            >
              Clear Selection
            </Button>
          )}
        </div>
      )}

      {filteredProducts.length === 0 && products.length > 0 && (
        <Card className="text-center py-12">
          <CardContent>
            <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No products found</h3>
            <p className="text-muted-foreground mb-4">
              No products match your search for "{searchQuery}"
            </p>
            <Button 
              variant="outline" 
              onClick={() => setSearchQuery("")}
            >
              Clear Search
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product) => (
          <Card key={product.id} className={`led-border ${selectedProducts.has(product.id) ? 'ring-2 ring-primary' : ''}`}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-start gap-2 flex-1">
                  <input
                    type="checkbox"
                    checked={selectedProducts.has(product.id)}
                    onChange={() => toggleProductSelection(product.id)}
                    className="mt-1 w-4 h-4 cursor-pointer"
                    data-testid={`select-product-${product.id}`}
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold mb-1" data-testid={`product-name-${product.id}`}>
                      {product.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      SKU: {product.sku}
                    </p>
                    <p className="text-lg font-bold text-primary">
                      ${product.price}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => setEditingProduct(product)}
                    data-testid={`edit-product-${product.id}`}
                  >
                    <Edit size={16} />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    data-testid={`delete-product-${product.id}`}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
              <Badge variant={product.isActive ? "default" : "secondary"}>
                {product.isActive ? "Active" : "Inactive"}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ProductForm({ categories, onClose, onSuccess, product = null }: ProductFormProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: product?.name || "",
    description: product?.description || "",
    extendedDescription: product?.extendedDescription || "",
    sku: product?.sku || "",
    price: product?.price || "",
    categoryId: product?.categoryId || "",
    imageUrl: product?.imageUrl || "",
    images: product?.images || [],
    specifications: product?.specifications || {},
    downloads: product?.downloads || [],
    relatedProducts: product?.relatedProducts || {},
    shippingInfo: product?.shippingInfo || "",
    isActive: product?.isActive ?? true,
  });

  const createProductMutation = useMutation({
    mutationFn: async (data) => {
      const url = product ? `/api/products/${product.id}` : "/api/products";
      const method = product ? "PUT" : "POST";
      await apiRequest(method, url, data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: `Product ${product ? "updated" : "created"} successfully`,
      });
      onSuccess();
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
        description: `Failed to ${product ? "update" : "create"} product`,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createProductMutation.mutate(formData);
  };

  return (
    <Card className="led-border">
      <CardHeader>
        <CardTitle>{product ? "Edit Product" : "Add New Product"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
                data-testid="product-name-input"
              />
            </div>
            
            <div>
              <Label htmlFor="sku">SKU *</Label>
              <Input
                id="sku"
                value={formData.sku}
                onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                required
                data-testid="product-sku-input"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="description">Short Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              data-testid="product-description-input"
              rows={2}
            />
          </div>

          <div>
            <Label htmlFor="extendedDescription">Extended Description (Rich Content)</Label>
            <Textarea
              id="extendedDescription"
              value={formData.extendedDescription}
              onChange={(e) => setFormData(prev => ({ ...prev, extendedDescription: e.target.value }))}
              placeholder="Detailed product information, specifications, usage instructions..."
              data-testid="product-extended-description-input"
              rows={4}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="price">Price *</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                required
                data-testid="product-price-input"
              />
            </div>
            
            <div>
              <Label htmlFor="category">Category</Label>
              <Select value={formData.categoryId} onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}>
                <SelectTrigger data-testid="product-category-select">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="imageUrl">Primary Image</Label>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    id="imageUrl"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
                    placeholder="https://example.com/image.jpg or /objects/..."
                    data-testid="product-image-input"
                  />
                  <ObjectUploader
                    maxNumberOfFiles={1}
                    maxFileSize={10485760}
                    onGetUploadParameters={async () => {
                      const response = await fetch('/api/objects/upload', {
                        method: 'POST',
                        credentials: 'include',
                      });
                      const data = await response.json();
                      return {
                        method: 'PUT' as const,
                        url: data.uploadURL,
                      };
                    }}
                    onComplete={async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                      if (result.successful && result.successful.length > 0) {
                        const uploadURL = result.successful[0].uploadURL;
                        const response = await fetch('/api/product-images', {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          credentials: 'include',
                          body: JSON.stringify({ imageURL: uploadURL }),
                        });
                        const data = await response.json();
                        setFormData(prev => ({ ...prev, imageUrl: data.objectPath }));
                        toast({
                          title: "Success",
                          description: "Image uploaded successfully",
                        });
                      }
                    }}
                    buttonClassName="shrink-0"
                  >
                    <Upload className="mr-2" size={16} />
                    Upload
                  </ObjectUploader>
                </div>
                {formData.imageUrl && (
                  <div className="mt-2 relative w-full h-48 bg-muted rounded-md overflow-hidden">
                    <img 
                      src={formData.imageUrl} 
                      alt="Product preview" 
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Additional Images Section */}
          <div>
            <Label>Additional Images (Gallery)</Label>
            <div className="space-y-3">
              {formData.images.map((image, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      value={image}
                      onChange={(e) => {
                        const newImages = [...formData.images];
                        newImages[index] = e.target.value;
                        setFormData(prev => ({ ...prev, images: newImages }));
                      }}
                      placeholder="https://example.com/gallery-image.jpg or /objects/..."
                      data-testid={`product-gallery-image-${index}`}
                    />
                    <ObjectUploader
                      maxNumberOfFiles={1}
                      maxFileSize={10485760}
                      onGetUploadParameters={async () => {
                        const response = await fetch('/api/objects/upload', {
                          method: 'POST',
                          credentials: 'include',
                        });
                        const data = await response.json();
                        return {
                          method: 'PUT' as const,
                          url: data.uploadURL,
                        };
                      }}
                      onComplete={async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                        if (result.successful && result.successful.length > 0) {
                          const uploadURL = result.successful[0].uploadURL;
                          const response = await fetch('/api/product-images', {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                            body: JSON.stringify({ imageURL: uploadURL }),
                          });
                          const data = await response.json();
                          const newImages = [...formData.images];
                          newImages[index] = data.objectPath;
                          setFormData(prev => ({ ...prev, images: newImages }));
                          toast({
                            title: "Success",
                            description: "Gallery image uploaded successfully",
                          });
                        }
                      }}
                      buttonClassName="shrink-0"
                    >
                      <Upload size={16} />
                    </ObjectUploader>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const newImages = formData.images.filter((_, i) => i !== index);
                        setFormData(prev => ({ ...prev, images: newImages }));
                      }}
                      data-testid={`remove-gallery-image-${index}`}
                    >
                      Remove
                    </Button>
                  </div>
                  {image && (
                    <div className="relative w-full h-32 bg-muted rounded-md overflow-hidden">
                      <img 
                        src={image} 
                        alt={`Gallery preview ${index + 1}`} 
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFormData(prev => ({ ...prev, images: [...prev.images, ""] }))}
                data-testid="add-gallery-image"
              >
                <Plus className="mr-2" size={16} />
                Add Image
              </Button>
            </div>
          </div>

          {/* Technical Specifications */}
          <div>
            <Label>Technical Specifications</Label>
            <div className="space-y-2">
              {Object.entries(formData.specifications).map(([key, value], index) => (
                <div key={index} className="grid grid-cols-2 gap-2">
                  <Input
                    value={key}
                    onChange={(e) => {
                      const newSpecs = { ...formData.specifications };
                      delete newSpecs[key];
                      newSpecs[e.target.value] = value;
                      setFormData(prev => ({ ...prev, specifications: newSpecs }));
                    }}
                    placeholder="Specification name (e.g., Voltage, Wattage)"
                    data-testid={`spec-key-${index}`}
                  />
                  <div className="flex gap-2">
                    <Input
                      value={String(value)}
                      onChange={(e) => {
                        const newSpecs = { ...formData.specifications };
                        newSpecs[key] = e.target.value;
                        setFormData(prev => ({ ...prev, specifications: newSpecs }));
                      }}
                      placeholder="Value (e.g., 12V, 24W)"
                      data-testid={`spec-value-${index}`}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const newSpecs = { ...formData.specifications };
                        delete newSpecs[key];
                        setFormData(prev => ({ ...prev, specifications: newSpecs }));
                      }}
                      data-testid={`remove-spec-${index}`}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFormData(prev => ({ 
                  ...prev, 
                  specifications: { ...prev.specifications, "": "" }
                }))}
                data-testid="add-specification"
              >
                <Plus className="mr-2" size={16} />
                Add Specification
              </Button>
            </div>
          </div>

          {/* Downloads Section */}
          <div>
            <Label>Downloads & Documentation</Label>
            <div className="space-y-3">
              {formData.downloads.map((download, index) => (
                <div key={index} className="space-y-2">
                  <div className="grid grid-cols-1 gap-2">
                    <Input
                      value={download.title}
                      onChange={(e) => {
                        const newDownloads = [...formData.downloads];
                        newDownloads[index] = { ...download, title: e.target.value };
                        setFormData(prev => ({ ...prev, downloads: newDownloads }));
                      }}
                      placeholder="Document title"
                      data-testid={`download-title-${index}`}
                    />
                    <div className="flex gap-2">
                      <Input
                        value={download.url}
                        onChange={(e) => {
                          const newDownloads = [...formData.downloads];
                          newDownloads[index] = { ...download, url: e.target.value };
                          setFormData(prev => ({ ...prev, downloads: newDownloads }));
                        }}
                        placeholder="Download URL or /objects/..."
                        data-testid={`download-url-${index}`}
                      />
                      <ObjectUploader
                        maxNumberOfFiles={1}
                        maxFileSize={52428800}
                        onGetUploadParameters={async () => {
                          const response = await fetch('/api/objects/upload', {
                            method: 'POST',
                            credentials: 'include',
                          });
                          const data = await response.json();
                          return {
                            method: 'PUT' as const,
                            url: data.uploadURL,
                          };
                        }}
                        onComplete={async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                          if (result.successful && result.successful.length > 0) {
                            const uploadURL = result.successful[0].uploadURL;
                            const response = await fetch('/api/product-images', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              credentials: 'include',
                              body: JSON.stringify({ imageURL: uploadURL }),
                            });
                            const data = await response.json();
                            const newDownloads = [...formData.downloads];
                            newDownloads[index] = { ...download, url: data.objectPath };
                            setFormData(prev => ({ ...prev, downloads: newDownloads }));
                            toast({
                              title: "Success",
                              description: "Document uploaded successfully",
                            });
                          }
                        }}
                        buttonClassName="shrink-0"
                      >
                        <Upload size={16} />
                      </ObjectUploader>
                    </div>
                    <div className="flex gap-2">
                      <Select
                        value={download.type}
                        onValueChange={(value) => {
                          const newDownloads = [...formData.downloads];
                          newDownloads[index] = { ...download, type: value };
                          setFormData(prev => ({ ...prev, downloads: newDownloads }));
                        }}
                      >
                        <SelectTrigger data-testid={`download-type-${index}`}>
                          <SelectValue placeholder="Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="datasheet">Datasheet</SelectItem>
                          <SelectItem value="installation_guide">Installation Guide</SelectItem>
                          <SelectItem value="warranty">Warranty</SelectItem>
                          <SelectItem value="manual">Manual</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const newDownloads = formData.downloads.filter((_, i) => i !== index);
                          setFormData(prev => ({ ...prev, downloads: newDownloads }));
                        }}
                        data-testid={`remove-download-${index}`}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFormData(prev => ({ 
                  ...prev, 
                  downloads: [...prev.downloads, { title: "", url: "", type: "datasheet" }]
                }))}
                data-testid="add-download"
              >
                <Plus className="mr-2" size={16} />
                Add Download
              </Button>
            </div>
          </div>

          {/* Shipping Information */}
          <div>
            <Label htmlFor="shippingInfo">Shipping Information</Label>
            <Textarea
              id="shippingInfo"
              value={formData.shippingInfo}
              onChange={(e) => setFormData(prev => ({ ...prev, shippingInfo: e.target.value }))}
              placeholder="Custom shipping details, lead times, special handling requirements..."
              data-testid="product-shipping-input"
              rows={2}
            />
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
              data-testid="product-active-checkbox"
            />
            <Label htmlFor="isActive">Product is active</Label>
          </div>

          <div className="flex gap-2">
            <Button 
              type="submit" 
              disabled={createProductMutation.isPending}
              data-testid="save-product-button"
            >
              {createProductMutation.isPending ? "Saving..." : (product ? "Update Product" : "Create Product")}
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function BulkEditForm({ categories, selectedProductIds, onClose, onSuccess }: BulkEditFormProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    categoryId: "",
    isActive: "",
    priceAdjustment: "",
    priceAdjustmentType: "percentage" as "percentage" | "fixed"
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/products/bulk-update", {
        productIds: selectedProductIds,
        updates: data
      });
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: `Successfully updated ${selectedProductIds.length} products`,
      });
      onSuccess();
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
        description: "Failed to update products",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const updates: any = {};
    
    if (formData.categoryId) {
      updates.categoryId = formData.categoryId;
    }
    
    if (formData.isActive !== "") {
      updates.isActive = formData.isActive === "true";
    }
    
    if (formData.priceAdjustment) {
      updates.priceAdjustment = {
        value: parseFloat(formData.priceAdjustment),
        type: formData.priceAdjustmentType
      };
    }
    
    if (Object.keys(updates).length === 0) {
      toast({
        title: "No Changes",
        description: "Please select at least one field to update",
        variant: "destructive",
      });
      return;
    }
    
    bulkUpdateMutation.mutate(updates);
  };

  return (
    <Card className="led-border">
      <CardHeader>
        <CardTitle>Bulk Edit Products ({selectedProductIds.length} selected)</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm text-muted-foreground">
              Only fill in the fields you want to update. Empty fields will not be changed.
            </p>
          </div>

          <div>
            <Label htmlFor="bulk-category">Change Category</Label>
            <Select 
              value={formData.categoryId} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}
            >
              <SelectTrigger id="bulk-category" data-testid="bulk-category-select">
                <SelectValue placeholder="Keep current categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Keep current categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="bulk-active">Change Active Status</Label>
            <Select 
              value={formData.isActive} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, isActive: value }))}
            >
              <SelectTrigger id="bulk-active" data-testid="bulk-active-select">
                <SelectValue placeholder="Keep current status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Keep current status</SelectItem>
                <SelectItem value="true">Set to Active</SelectItem>
                <SelectItem value="false">Set to Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="bulk-price">Price Adjustment</Label>
            <div className="flex gap-2">
              <Input
                id="bulk-price"
                type="number"
                step="0.01"
                value={formData.priceAdjustment}
                onChange={(e) => setFormData(prev => ({ ...prev, priceAdjustment: e.target.value }))}
                placeholder="0.00"
                data-testid="bulk-price-input"
              />
              <Select 
                value={formData.priceAdjustmentType} 
                onValueChange={(value: "percentage" | "fixed") => setFormData(prev => ({ ...prev, priceAdjustmentType: value }))}
              >
                <SelectTrigger className="w-[180px]" data-testid="bulk-price-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">% Change</SelectItem>
                  <SelectItem value="fixed">$ Amount</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {formData.priceAdjustmentType === "percentage" 
                ? "Enter positive value to increase, negative to decrease (e.g., 10 for +10%, -5 for -5%)"
                : "Enter positive value to add, negative to subtract from current price"}
            </p>
          </div>

          <div className="flex gap-2">
            <Button 
              type="submit" 
              disabled={bulkUpdateMutation.isPending}
              data-testid="bulk-save-button"
            >
              {bulkUpdateMutation.isPending ? "Updating..." : `Update ${selectedProductIds.length} Products`}
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function OrdersTab() {
  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
    retry: false,
  });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Orders Management</h2>
      
      <div className="space-y-4">
        {orders.map((order) => (
          <Card key={order.id} className="led-border">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold" data-testid={`admin-order-${order.id}`}>
                    Order {order.orderNumber}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString()} • {order.orderItems?.length || 0} items
                  </p>
                  <p className="text-sm">Customer: {order.user?.email || "Guest"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={order.status === "completed" ? "default" : "secondary"}>
                    {order.status}
                  </Badge>
                  <span className="font-bold text-primary">${order.total}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function CategoriesTab() {
  const { toast } = useToast();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: "", description: "", slug: "" });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
    retry: false,
  });

  const createCategoryMutation = useMutation({
    mutationFn: async (data) => {
      await apiRequest("POST", "/api/categories", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Category created successfully",
      });
      setNewCategory({ name: "", description: "", slug: "" });
      setShowAddForm(false);
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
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
        description: "Failed to create category",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createCategoryMutation.mutate(newCategory);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Categories Management</h2>
        <Button 
          onClick={() => setShowAddForm(!showAddForm)}
          data-testid="add-category-button"
        >
          <Plus className="mr-2" size={16} />
          Add Category
        </Button>
      </div>

      {showAddForm && (
        <Card className="led-border">
          <CardHeader>
            <CardTitle>Add New Category</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="cat-name">Category Name *</Label>
                <Input
                  id="cat-name"
                  value={newCategory.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
                    setNewCategory(prev => ({ ...prev, name, slug }));
                  }}
                  required
                  data-testid="category-name-input"
                />
              </div>
              
              <div>
                <Label htmlFor="cat-slug">Slug *</Label>
                <Input
                  id="cat-slug"
                  value={newCategory.slug}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, slug: e.target.value }))}
                  required
                  data-testid="category-slug-input"
                />
              </div>
              
              <div>
                <Label htmlFor="cat-description">Description</Label>
                <Textarea
                  id="cat-description"
                  value={newCategory.description}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, description: e.target.value }))}
                  data-testid="category-description-input"
                />
              </div>

              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  disabled={createCategoryMutation.isPending}
                  data-testid="save-category-button"
                >
                  {createCategoryMutation.isPending ? "Creating..." : "Create Category"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((category) => (
          <Card key={category.id} className="led-border">
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold mb-1" data-testid={`category-name-${category.id}`}>
                    {category.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    Slug: {category.slug}
                  </p>
                  {category.description && (
                    <p className="text-sm text-muted-foreground">
                      {category.description}
                    </p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" data-testid={`edit-category-${category.id}`}>
                    <Edit size={16} />
                  </Button>
                  <Button variant="ghost" size="icon" data-testid={`delete-category-${category.id}`}>
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
