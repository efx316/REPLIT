import { useState, useMemo, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import useEmblaCarousel from "embla-carousel-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { 
  Bolt, 
  ShoppingBag, 
  Search, 
  ShoppingCart, 
  User,
  Award,
  Drill,
  Truck,
  Headphones,
  MapPin,
  Phone,
  Mail,
  Facebook,
  Clock,
  CreditCard,
  Menu,
  Plus,
  Calculator,
  ArrowRight,
  ArrowDownRight
} from "lucide-react";
import RecentlyViewedProducts from "@/components/widgets/RecentlyViewedProducts";

export default function Landing() {
  const [searchQuery, setSearchQuery] = useState("");
  const [email, setEmail] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const { toast } = useToast();
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  // Hero carousel setup
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, duration: 30 });
  
  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    
    const intervalId = setInterval(() => {
      scrollNext();
    }, 4000); // Change slide every 4 seconds

    return () => clearInterval(intervalId);
  }, [emblaApi, scrollNext]);

  // Fetch products for featured section
  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
    retry: false,
  });

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ["/api/categories"],
    retry: false,
  });

  // Newsletter subscription
  const newsletterMutation = useMutation({
    mutationFn: async (email: string) => {
      await apiRequest("POST", "/api/newsletter", { email });
    },
    onSuccess: () => {
      toast({
        title: "Success!",
        description: "Thank you for subscribing to our newsletter.",
      });
      setEmail("");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to subscribe. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Order tracking
  const trackOrderMutation = useMutation({
    mutationFn: async (orderNumber: string) => {
      const response = await apiRequest("GET", `/api/orders/track/${orderNumber}`);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Order Found",
        description: `Order ${data.orderNumber} is ${data.status}`,
      });
    },
    onError: (error) => {
      toast({
        title: "Order Not Found",
        description: "Please check your order number and try again.",
        variant: "destructive",
      });
    },
  });

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      newsletterMutation.mutate(email);
    }
  };

  const handleTrackOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (orderNumber) {
      trackOrderMutation.mutate(orderNumber);
    }
  };

  const featuredProducts = products.slice(0, 3);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      {/* Hero Section */}
      <section id="home" className="relative bg-gradient-to-br from-background via-muted/20 to-background py-24">
        <div className="absolute inset-0 opacity-30 overflow-hidden" ref={emblaRef}>
          <div className="flex">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="flex-[0_0_100%] min-w-0">
                <img 
                  src={`/hero-bg-${index}.jpg`} 
                  alt={`Professional electrical installation with LED lighting - Slide ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
        <div className="relative container mx-auto px-4 text-center">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-6xl font-bold mb-4 animated-gradient-text">
              LED STRIP LIGHTING
            </h1>
            <h2 className="text-xl md:text-2xl font-semibold mb-2 animated-gradient-text">
              CUSTOM LENGTHS
            </h2>
            <h2 className="text-xl md:text-2xl font-semibold mb-2 animated-gradient-text">
              MADE TO ORDER
            </h2>
            <h2 className="text-xl md:text-2xl font-semibold mb-6 animated-gradient-text">
              RAPID TURNAROUND
            </h2>
            <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
              Professional grade LED strip lighting and accessories for contractors and DIY home improvements. 
              A family business based on the Gold Coast for over 20 years, we custom make your lighting solutions at our factory for rapid delivery.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg"
                className="bg-primary text-primary-foreground glow-effect hover:bg-primary/90"
                onClick={() => window.location.href = "/api/login"}
                data-testid="shop-now-button"
              >
                <ShoppingBag className="mr-2" size={20} />
                Shop Now
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                className="border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                data-testid="view-catalog-button"
              >
                <Search className="mr-2" size={20} />
                View Catalog
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section id="products" className="py-16 bg-card/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h3 className="text-4xl font-bold mb-4">Featured LED Products</h3>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Discover our premium selection of LED components and electrical solutions, trusted by professionals Australia-wide.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {/* LED Strip Lighting */}
            <Card className="led-border led-breathing hover:scale-105 glow-effect" style={{transition: `all var(--led-transition-speed, 0.3s)`}}>
              <CardContent className="p-6 led-strip-horizontal">
                <img 
                  src="/led-strip-product.jpg" 
                  alt="High-quality LED Strip Lighting Solutions" 
                  className="w-full h-48 object-cover rounded-lg mb-4"
                />
                <h4 className="text-xl font-semibold mb-2 text-foreground">LED Strip Lighting</h4>
                <p className="text-muted-foreground mb-4">Professional-grade flexible LED strips for commercial and residential applications.</p>
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-primary">From $45.00</span>
                  <Button 
                    variant="secondary"
                    onClick={() => window.location.href = "/api/login"}
                    data-testid="add-to-cart-strips"
                  >
                    <Plus className="mr-1" size={16} />
                    Add to Cart
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* LED Components */}
            <Card className="led-border led-pulse hover:scale-105 glow-effect" style={{transition: `all var(--led-transition-speed, 0.3s)`}}>
              <CardContent className="p-6 led-strip-horizontal">
                <img 
                  src="https://images.unsplash.com/photo-1518709779329-5c2b6c5e0d7a?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600" 
                  alt="Modern electrical components and LED modules" 
                  className="w-full h-48 object-cover rounded-lg mb-4"
                />
                <h4 className="text-xl font-semibold mb-2 text-foreground">LED Components</h4>
                <p className="text-muted-foreground mb-4">High-performance LED modules, drivers, and control systems for custom installations.</p>
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-primary">From $25.00</span>
                  <Button 
                    variant="secondary"
                    onClick={() => window.location.href = "/api/login"}
                    data-testid="add-to-cart-components"
                  >
                    <Plus className="mr-1" size={16} />
                    Add to Cart
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Professional Installation */}
            <Card className="led-border led-glow hover:scale-105 glow-effect" style={{transition: `all var(--led-transition-speed, 0.3s)`}}>
              <CardContent className="p-6 led-strip-horizontal">
                <img 
                  src="https://images.unsplash.com/photo-1621264448270-9ef00e88a935?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600" 
                  alt="Professional electrical installation and wiring services" 
                  className="w-full h-48 object-cover rounded-lg mb-4"
                />
                <h4 className="text-xl font-semibold mb-2 text-foreground">Installation Services</h4>
                <p className="text-muted-foreground mb-4">Expert installation and consultation services for all your electrical needs.</p>
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-primary">Quote</span>
                  <Button 
                    variant="secondary"
                    data-testid="request-quote-button"
                  >
                    <Calculator className="mr-1" size={16} />
                    Get Quote
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="text-center">
            <Button 
              size="lg"
              onClick={() => window.location.href = "/api/login"}
              data-testid="view-all-products"
              className="led-glow-intense led-pulse-hover"
            >
              View All Products
              <ArrowRight className="ml-2" size={20} />
            </Button>
          </div>
        </div>
      </section>

      {/* Customer Account & Order Tracking */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Customer Login */}
              <Card className="led-border led-breathing">
                <CardContent className="p-8 led-strip-vertical">
                  <h3 className="text-2xl font-bold mb-6 text-center">Customer Account</h3>
                  
                  <div className="space-y-6">
                    <div className="text-center space-y-4">
                      <div className="w-16 h-16 bg-primary rounded-full mx-auto flex items-center justify-center">
                        <User className="text-primary-foreground text-2xl" />
                      </div>
                      <p className="text-muted-foreground">
                        Sign in to access your account, track orders, and manage your preferences.
                      </p>
                      <Button 
                        className="w-full"
                        onClick={() => window.location.href = "/api/login"}
                        data-testid="sign-in-button"
                      >
                        <User className="mr-2" size={20} />
                        Sign In / Create Account
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Order Tracking */}
              <Card className="led-border">
                <CardContent className="p-8">
                  <h3 className="text-2xl font-bold mb-6 text-center">Track Your Order</h3>
                  <form onSubmit={handleTrackOrder} className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium mb-2">Order Number</label>
                      <Input
                        type="text"
                        placeholder="EFX-2024-001234"
                        value={orderNumber}
                        onChange={(e) => setOrderNumber(e.target.value)}
                        data-testid="order-number-input"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full" 
                      variant="secondary"
                      disabled={trackOrderMutation.isPending}
                      data-testid="track-order-button"
                    >
                      <Search className="mr-2" size={20} />
                      {trackOrderMutation.isPending ? "Tracking..." : "Track Order"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Business Info */}
      <section id="about" className="py-16 bg-card/30">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Company Information */}
              <div className="lg:col-span-2">
                <h3 className="text-3xl font-bold mb-6">About Electronic FX</h3>
                <div className="space-y-6 text-muted-foreground">
                  <p className="text-lg leading-relaxed">
                    Electronic FX Pty Ltd is Queensland's premier supplier of professional LED lighting solutions and electrical components. 
                    Based in Carrara, we've been serving contractors, electricians, and businesses across the Gold Coast and beyond with 
                    cutting-edge LED technology and expert installation services.
                  </p>
                  <p className="leading-relaxed">
                    Our extensive product range includes high-quality LED strip lighting, professional-grade modules, drivers, and control systems. 
                    Whether you're working on a commercial fit-out, residential renovation, or custom installation project, our team provides 
                    the expertise and products you need to deliver exceptional results.
                  </p>
                  
                  {/* Key Features */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center mt-1">
                        <Award className="text-primary-foreground text-sm" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">Professional Grade</h4>
                        <p className="text-sm">Commercial quality components for lasting reliability</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center mt-1">
                        <Drill className="text-primary-foreground text-sm" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">Expert Installation</h4>
                        <p className="text-sm">Qualified electricians for professional setup</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center mt-1">
                        <Truck className="text-primary-foreground text-sm" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">Fast Delivery</h4>
                        <p className="text-sm">Quick dispatch across Queensland</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center mt-1">
                        <Headphones className="text-primary-foreground text-sm" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">Technical Support</h4>
                        <p className="text-sm">Expert guidance for your projects</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <Card id="contact" className="led-border">
                <CardContent className="p-6">
                  <h4 className="text-xl font-bold mb-6">Contact & Location</h4>
                  
                  {/* Business Details */}
                  <div className="space-y-4 mb-6">
                    <div className="flex items-start space-x-3">
                      <MapPin className="text-primary mt-1" size={20} />
                      <div>
                        <p className="font-medium">Electronic FX Pty Ltd</p>
                        <p className="text-sm text-muted-foreground">Unit 13, 17 Indy court</p>
                        <p className="text-sm text-muted-foreground">Carrara, Queensland 4211</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <Phone className="text-primary" size={20} />
                      <a href="tel:(07) 5527 2888" className="text-primary hover:text-primary/80">(07) 5527 2888</a>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <Mail className="text-primary" size={20} />
                      <a href="mailto:admin@efx.net.au" className="text-primary hover:text-primary/80">admin@efx.net.au</a>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <Facebook className="text-primary" size={20} />
                      <a href="https://www.facebook.com/electronicfx/" target="_blank" rel="noopener noreferrer" className="text-primary hover:text-primary/80">Follow us on Facebook</a>
                    </div>
                  </div>

                  {/* Business Hours */}
                  <div className="border-t border-border pt-4">
                    <h5 className="font-semibold mb-3 flex items-center">
                      <Clock className="mr-2" size={16} />
                      Business Hours
                    </h5>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Monday - Friday</span>
                        <span className="text-muted-foreground">7:00 AM - 4:00 PM</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Saturday</span>
                        <span className="text-muted-foreground">Closed</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Sunday</span>
                        <span className="text-muted-foreground">Closed</span>
                      </div>
                    </div>
                  </div>

                  {/* Get ArrowDownRight Button */}
                  <Button 
                    className="w-full mt-6"
                    onClick={() => window.open("https://www.google.com/maps/dir/?api=1&destination=Unit+13+17+Indy+court+Carrara+QLD+4211", "_blank")}
                    data-testid="get-directions-button"
                  >
                    <ArrowDownRight className="mr-2" size={20} />
                    Get ArrowDownRight
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Payment Methods */}
      <section className="py-12 bg-background border-t border-border">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h4 className="text-lg font-semibold mb-6 flex items-center justify-center">
              <CreditCard className="mr-2" size={20} />
              Secure Payment Options
            </h4>
            <div className="flex flex-wrap justify-center items-center gap-6 opacity-70 text-sm">
              <Badge variant="outline">Apple Pay</Badge>
              <Badge variant="outline">Google Pay</Badge>
              <Badge variant="outline">Visa</Badge>
              <Badge variant="outline">Mastercard</Badge>
              <Badge variant="outline">American Express</Badge>
              <Badge variant="outline">JCB</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-4">Secure checkout powered by Square</p>
          </div>
        </div>
      </section>

      {/* Recently Viewed Products Widget */}
      <section className="py-16 bg-card/30">
        <div className="container mx-auto px-4">
          <RecentlyViewedProducts limit={6} variant="compact" />
        </div>
      </section>

      {/* Newsletter Signup */}
      <section className="py-16 bg-gradient-to-r from-primary/10 to-accent/10">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <h3 className="text-3xl font-bold mb-4">Stay in the Loop</h3>
            <p className="text-muted-foreground mb-8">
              Get the latest product updates, installation tips, and exclusive offers delivered to your inbox.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
              <Input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1"
                required
                data-testid="newsletter-email-input"
              />
              <Button 
                type="submit" 
                className="pulse-glow"
                disabled={newsletterMutation.isPending}
                data-testid="newsletter-signup-button"
              >
                {newsletterMutation.isPending ? "Signing Up..." : "Sign Up"}
              </Button>
            </form>
            <p className="text-xs text-muted-foreground mt-4">
              This form is protected by reCAPTCHA and the Google Privacy Policy and Terms of Service apply.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card py-12 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Company Info */}
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 relative overflow-hidden rounded-lg glow-effect">
                  <img 
                    src="/handlogo.png" 
                    alt="Electronic FX Logo" 
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="font-bold text-lg">Electronic FX</span>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Professional LED lighting solutions and electrical components for contractors and businesses across Queensland.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h5 className="font-semibold mb-4">Quick Links</h5>
              <ul className="space-y-2 text-sm">
                <li><a href="#home" className="text-muted-foreground hover:text-primary transition-colors">Home</a></li>
                <li><a href="#products" className="text-muted-foreground hover:text-primary transition-colors">Products</a></li>
                <li><a href="#about" className="text-muted-foreground hover:text-primary transition-colors">About Us</a></li>
                <li><a href="#contact" className="text-muted-foreground hover:text-primary transition-colors">Contact</a></li>
                <li><Link href="/privacy-policy" className="text-muted-foreground hover:text-primary transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms-of-use" className="text-muted-foreground hover:text-primary transition-colors">Terms of Use</Link></li>
              </ul>
            </div>

            {/* Support */}
            <div>
              <h5 className="font-semibold mb-4">Support</h5>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Order Tracking</a></li>
                <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Installation Guide</a></li>
                <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Technical Support</a></li>
                <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Returns & Warranty</a></li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h5 className="font-semibold mb-4">Contact Info</h5>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>Unit 13, 17 Indy court<br />Carrara, QLD 4211</p>
                <p><a href="tel:(07) 5527 2888" className="hover:text-primary transition-colors">(07) 5527 2888</a></p>
                <p><a href="mailto:admin@efx.net.au" className="hover:text-primary transition-colors">admin@efx.net.au</a></p>
              </div>
            </div>
          </div>

          <Separator className="my-8" />
          <div className="text-center text-sm text-muted-foreground">
            <p>&copy; {currentYear} Electronic FX Pty Ltd. All rights reserved. | Professional LED & Electrical Solutions</p>
          </div>
        </div>
      </footer>
      
    </div>
  );
}
