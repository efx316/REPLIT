import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  ShoppingCart, 
  Package, 
  ChevronDown, 
  ChevronUp, 
  Download, 
  FileText, 
  Truck, 
  Mail, 
  Phone,
  ArrowLeft,
  Star,
  Check,
  GitCompare,
  Heart
} from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useComparison } from "@/contexts/ComparisonContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useAuth } from "@/hooks/useAuth";
import RecentlyViewedProducts from "@/components/widgets/RecentlyViewedProducts";

// Contact form validation schema
const contactFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().optional(),
  message: z.string().min(1, "Message is required").max(1000, "Message must be less than 1000 characters"),
});

type ContactFormData = z.infer<typeof contactFormSchema>;

interface ProductVariant {
  id: string;
  name: string;
  sku?: string;
  price: string;
  variantType: "kelvin" | "voltage";
  kelvin?: number;
  voltage?: number;
}

interface ProductDownload {
  title: string;
  url: string;
  type: "datasheet" | "installation_guide" | "warranty" | "manual" | "other";
}

interface RelatedProduct {
  productId: string;
  title: string;
  url?: string;
}

interface ProductWithDetails {
  id: string;
  name: string;
  description?: string;
  extendedDescription?: string;
  sku?: string;
  price: string;
  imageUrl?: string;
  images?: string[];
  specifications?: Record<string, string | number | string[]>;
  downloads?: ProductDownload[];
  relatedProducts?: Record<string, RelatedProduct[]>;
  shippingInfo?: string;
  isActive?: boolean;
  variants?: ProductVariant[];
  selectedVariantId?: string;
  selectedVariant?: ProductVariant;
}

export default function ProductDetail() {
  const params = useParams();
  const productId = params.id as string;
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const { addToComparison, removeFromComparison, isInComparison, comparisonProducts } = useComparison();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  
  // Contact form with validation
  const contactForm = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      message: "",
    },
  });
  
  // Collapsible states
  const [expandedSections, setExpandedSections] = useState({
    description: true,
    specifications: false,
    downloads: false,
    related: false,
    shipping: false,
    contact: false
  });

  // Fetch product with details
  const { data: product, isLoading } = useQuery<ProductWithDetails>({
    queryKey: [`/api/products/${productId}`],
    enabled: !!productId,
    retry: false,
  });

  const variants = product?.variants || [];
  
  // Find currently selected variant or use master product
  const currentVariant = selectedVariantId 
    ? variants.find(v => v.id === selectedVariantId)
    : product?.selectedVariant || null;

  const displayProduct = currentVariant || product;
  const displayPrice = parseFloat(displayProduct?.price || "0");
  
  // Product images for gallery
  const productImages = product?.images && product.images.length > 0 
    ? product.images 
    : product?.imageUrl 
    ? [product.imageUrl]
    : [];

  // Set initial selected variant
  useEffect(() => {
    if (product) {
      if (product.selectedVariantId) {
        setSelectedVariantId(product.selectedVariantId);
      } else if (variants.length > 0) {
        setSelectedVariantId(variants[0].id);
      }
    }
  }, [product, variants]);

  // Track recently viewed product
  useEffect(() => {
    if (product && isAuthenticated) {
      // Track this product as recently viewed
      apiRequest("POST", "/api/recently-viewed", {
        productId: product.id
      }).catch(error => {
        console.error("Failed to track recently viewed product:", error);
        // Silently fail - this is not critical functionality
      });
    }
  }, [product?.id, isAuthenticated]);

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

  // Contact form mutation
  const contactMutation = useMutation({
    mutationFn: async (formData: ContactFormData) => {
      await apiRequest("POST", "/api/contact", {
        ...formData,
        productId: product?.id,
        productName: product?.name,
        subject: `Product Inquiry: ${product?.name}`
      });
    },
    onSuccess: () => {
      toast({
        title: "Message Sent",
        description: "We'll get back to you within 24 hours.",
      });
      contactForm.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAddToCart = () => {
    addToCartMutation.mutate();
  };

  const handleCompareToggle = () => {
    if (!product) return;
    
    const inComparison = isInComparison(product.id);
    const canAddMore = comparisonProducts.length < 4;
    
    if (inComparison) {
      removeFromComparison(product.id);
      toast({
        title: "Removed from Comparison",
        description: `${product.name} removed from comparison.`,
      });
    } else {
      if (!canAddMore) {
        toast({
          title: "Comparison Limit Reached",
          description: "You can compare up to 4 products at a time.",
          variant: "destructive",
        });
        return;
      }
      addToComparison({
        id: product.id,
        name: product.name,
        price: currentVariant?.price || product.price,
        imageUrl: product.imageUrl,
        category: product.specifications?.category as string | undefined,
        specifications: product.specifications,
      });
      toast({
        title: "Added to Comparison",
        description: `${product.name} added to comparison.`,
      });
    }
  };

  const handleWishlistToggle = async () => {
    if (!product) return;
    
    try {
      const inWishlist = isInWishlist(product.id);
      
      if (inWishlist) {
        await removeFromWishlist(product.id);
        toast({
          title: "Removed from Wishlist",
          description: `${product.name} removed from wishlist.`,
        });
      } else {
        await addToWishlist(product.id);
        toast({
          title: "Added to Wishlist",
          description: `${product.name} added to wishlist.`,
        });
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("sign in")) {
        toast({
          title: "Please Sign In",
          description: error.message,
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
      } else {
        toast({
          title: "Error",
          description: "Failed to update wishlist. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const handleVariantChange = (variantId: string) => {
    setSelectedVariantId(variantId);
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleContactSubmit = (data: ContactFormData) => {
    contactMutation.mutate(data);
  };

  if (!productId) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <p className="text-center text-muted-foreground">Invalid product URL.</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center py-20">
            <h1 className="text-2xl font-bold mb-4">Product Not Found</h1>
            <p className="text-muted-foreground mb-6">The product you're looking for doesn't exist.</p>
            <Link href="/products">
              <Button data-testid="back-to-products">
                <ArrowLeft className="mr-2" size={16} />
                Back to Products
              </Button>
            </Link>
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
        {/* Breadcrumb */}
        <div className="mb-6">
          <nav className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Link href="/products" className="hover:text-foreground">Products</Link>
            <span>/</span>
            <span className="text-foreground">{product.name}</span>
          </nav>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Left Column - Images */}
          <div className="space-y-4">
            {/* Main Image */}
            <div className="aspect-square bg-secondary rounded-lg overflow-hidden">
              {productImages.length > 0 ? (
                <img 
                  src={productImages[selectedImageIndex]} 
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-secondary to-muted">
                  <Package className="text-secondary-foreground" size={64} />
                </div>
              )}
            </div>

            {/* Image Thumbnails */}
            {productImages.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {productImages.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                      selectedImageIndex === index 
                        ? 'border-primary' 
                        : 'border-transparent hover:border-border'
                    }`}
                  >
                    <img 
                      src={image} 
                      alt={`${product.name} view ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column - Product Info */}
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2" data-testid="product-title">
                {product.name}
              </h1>
              
              {displayProduct?.sku && (
                <p className="text-muted-foreground" data-testid="product-sku">
                  SKU: {displayProduct.sku}
                </p>
              )}
            </div>

            {/* Price */}
            <div>
              {isAuthenticated ? (
                <p className="text-4xl font-bold text-primary" data-testid="product-price">
                  ${displayPrice.toFixed(2)}
                </p>
              ) : (
                <p className="text-lg text-muted-foreground" data-testid="product-price">
                  Login to see pricing
                </p>
              )}
              {currentVariant && (
                <Badge variant="secondary" className="mt-2">
                  {currentVariant.variantType === "kelvin" 
                    ? `${currentVariant.kelvin}K` 
                    : `${currentVariant.voltage}V`
                  }
                </Badge>
              )}
            </div>

            {/* Variant Selection */}
            {variants.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-semibold">Available Options:</h3>
                
                <Select 
                  value={selectedVariantId}
                  onValueChange={handleVariantChange}
                  data-testid="product-variant-selector"
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select option" />
                  </SelectTrigger>
                  <SelectContent>
                    {variants.map(variant => (
                      <SelectItem key={variant.id} value={variant.id}>
                        {variant.variantType === "kelvin" ? `${variant.kelvin}K` : `${variant.voltage}V`}
                        {isAuthenticated && ` - $${parseFloat(variant.price).toFixed(2)}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Add to Cart, Wishlist and Compare */}
            <div className="space-y-4">
              <div className="flex gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span 
                      className="inline-flex flex-1"
                      tabIndex={addToCartMutation.isPending ? 0 : undefined}
                      aria-disabled={addToCartMutation.isPending ? "true" : undefined}
                    >
                      <Button
                        size="lg"
                        onClick={handleAddToCart}
                        disabled={addToCartMutation.isPending}
                        className="w-full glow-effect"
                        data-testid="add-to-cart-button"
                        style={addToCartMutation.isPending ? { pointerEvents: 'none' } : undefined}
                      >
                        <ShoppingCart className="mr-2" size={20} />
                        {addToCartMutation.isPending ? "Adding..." : "Add to Cart"}
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{addToCartMutation.isPending ? "Please wait, adding to cart..." : "Add this product to your cart"}</p>
                  </TooltipContent>
                </Tooltip>
                
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="lg"
                      variant={product && isInWishlist(product.id) ? "default" : "outline"}
                      onClick={handleWishlistToggle}
                      data-testid="wishlist-product-button"
                    >
                      <Heart size={20} className={product && isInWishlist(product.id) ? "fill-current" : ""} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      {product && isInWishlist(product.id)
                        ? "Remove from wishlist"
                        : "Add to wishlist"}
                    </p>
                  </TooltipContent>
                </Tooltip>
                
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span 
                      className="inline-flex"
                      tabIndex={!product || (!isInComparison(product.id) && comparisonProducts.length >= 4) ? 0 : undefined}
                      aria-disabled={!product || (!isInComparison(product.id) && comparisonProducts.length >= 4) ? "true" : undefined}
                    >
                      <Button
                        size="lg"
                        variant={product && isInComparison(product.id) ? "default" : "outline"}
                        onClick={handleCompareToggle}
                        disabled={!product || (!isInComparison(product.id) && comparisonProducts.length >= 4)}
                        data-testid="compare-product-button"
                        style={!product || (!isInComparison(product.id) && comparisonProducts.length >= 4) ? { pointerEvents: 'none' } : undefined}
                      >
                        <GitCompare size={20} />
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      {!product || (!isInComparison(product.id) && comparisonProducts.length >= 4)
                        ? "Comparison limit reached (max 4 products)"
                        : product && isInComparison(product.id)
                        ? "Remove from comparison"
                        : "Add product to compare"}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>

              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Check size={16} className="text-green-600" />
                <span>In stock, ready to ship</span>
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Sections */}
        <div className="space-y-4">
          {/* Description */}
          <Collapsible 
            open={expandedSections.description} 
            onOpenChange={() => toggleSection('description')}
          >
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors" data-testid="description-section">
                  <CardTitle className="flex items-center justify-between">
                    DESCRIPTION
                    {expandedSections.description ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </CardTitle>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    {product.extendedDescription ? (
                      <div dangerouslySetInnerHTML={{ __html: product.extendedDescription }} />
                    ) : (
                      <p>{product.description || "Professional LED component for electrical installations."}</p>
                    )}
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          {/* Specifications */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <Collapsible 
              open={expandedSections.specifications} 
              onOpenChange={() => toggleSection('specifications')}
            >
              <Card>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors" data-testid="specifications-section">
                    <CardTitle className="flex items-center justify-between">
                      SPECIFICATIONS
                      {expandedSections.specifications ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </CardTitle>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <tbody>
                          {Object.entries(product.specifications).map(([key, value]) => (
                            <tr key={key} className="border-b border-border">
                              <td className="py-3 pr-4 font-medium text-sm capitalize">
                                {key.replace(/([A-Z])/g, ' $1').trim()}
                              </td>
                              <td className="py-3 text-sm">
                                {Array.isArray(value) ? value.join(', ') : String(value)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          )}

          {/* Downloads */}
          {product.downloads && product.downloads.length > 0 && (
            <Collapsible 
              open={expandedSections.downloads} 
              onOpenChange={() => toggleSection('downloads')}
            >
              <Card>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors" data-testid="downloads-section">
                    <CardTitle className="flex items-center justify-between">
                      DOWNLOADS
                      {expandedSections.downloads ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </CardTitle>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Make life easier with all relevant downloadable information.
                    </p>
                    <div className="space-y-2">
                      {product.downloads.map((download, index) => (
                        <a
                          key={index}
                          href={download.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-3 p-3 rounded-lg hover:bg-accent transition-colors"
                        >
                          <FileText size={20} className="text-primary" />
                          <span className="flex-1">{download.title}</span>
                          <Download size={16} className="text-muted-foreground" />
                        </a>
                      ))}
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          )}

          {/* Related Accessories */}
          {product.relatedProducts && Object.keys(product.relatedProducts).length > 0 && (
            <Collapsible 
              open={expandedSections.related} 
              onOpenChange={() => toggleSection('related')}
            >
              <Card>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors" data-testid="related-section">
                    <CardTitle className="flex items-center justify-between">
                      RELATED ACCESSORIES
                      {expandedSections.related ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </CardTitle>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Explore our selection of compatible components to complete your setup seamlessly.
                    </p>
                    
                    <div className="space-y-6">
                      {Object.entries(product.relatedProducts).map(([category, products]) => (
                        <div key={category}>
                          <h4 className="font-semibold mb-3 uppercase text-sm">{category}</h4>
                          <ol className="space-y-2">
                            {products.map((relatedProduct, index) => (
                              <li key={index}>
                                {relatedProduct.url ? (
                                  <a 
                                    href={relatedProduct.url}
                                    className="text-primary hover:underline"
                                  >
                                    {index + 1}. {relatedProduct.title}
                                  </a>
                                ) : (
                                  <span className="text-muted-foreground">
                                    {index + 1}. {relatedProduct.title}
                                  </span>
                                )}
                              </li>
                            ))}
                          </ol>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          )}

          {/* Shipping Information */}
          <Collapsible 
            open={expandedSections.shipping} 
            onOpenChange={() => toggleSection('shipping')}
          >
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors" data-testid="shipping-section">
                  <CardTitle className="flex items-center justify-between">
                    SHIPPING INFORMATION
                    {expandedSections.shipping ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </CardTitle>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <Truck size={20} className="text-primary mt-1" />
                      <div>
                        <h4 className="font-semibold mb-2">Ready to light up your space?</h4>
                        <p className="text-sm text-muted-foreground">
                          We're excited to connect you with your new lighting solutions!
                        </p>
                      </div>
                    </div>

                    {product.shippingInfo ? (
                      <div className="prose prose-sm max-w-none dark:prose-invert">
                        <p>{product.shippingInfo}</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h5 className="font-medium mb-2">Standard Delivery</h5>
                          <p className="text-sm text-muted-foreground">2-3 working days</p>
                        </div>
                        <div>
                          <h5 className="font-medium mb-2">Express Delivery</h5>
                          <p className="text-sm text-muted-foreground">1-2 working days</p>
                        </div>
                      </div>
                    )}

                    <div className="bg-accent/50 p-4 rounded-lg">
                      <p className="text-sm">
                        <strong>Free</strong> standard delivery on orders over $199.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          {/* Ask a Question */}
          <Collapsible 
            open={expandedSections.contact} 
            onOpenChange={() => toggleSection('contact')}
          >
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors" data-testid="contact-section">
                  <CardTitle className="flex items-center justify-between">
                    ASK A QUESTION
                    {expandedSections.contact ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </CardTitle>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <Form {...contactForm}>
                    <form onSubmit={contactForm.handleSubmit(handleContactSubmit)} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={contactForm.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Name *</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  data-testid="contact-name-input"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={contactForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email *</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  type="email"
                                  data-testid="contact-email-input"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <FormField
                        control={contactForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="tel"
                                data-testid="contact-phone-input"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={contactForm.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Message *</FormLabel>
                            <FormControl>
                              <Textarea
                                {...field}
                                rows={4}
                                placeholder="Ask us about specifications, compatibility, installation, or anything else..."
                                data-testid="contact-message-input"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <Button 
                        type="submit"
                        disabled={contactMutation.isPending}
                        data-testid="contact-submit-button"
                      >
                        <Mail className="mr-2" size={16} />
                        {contactMutation.isPending ? "Sending..." : "Send Message"}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        </div>

        {/* Recently Viewed Products Widget */}
        {isAuthenticated && (
          <div className="container mx-auto px-4 py-8">
            <RecentlyViewedProducts limit={6} variant="full" />
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}