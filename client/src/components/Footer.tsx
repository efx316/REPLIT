import { useState, useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { 
  Bolt, 
  MapPin, 
  Phone, 
  Mail, 
  Facebook, 
  Clock,
  CreditCard,
  Shield
} from "lucide-react";

export default function Footer() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const currentYear = useMemo(() => new Date().getFullYear(), []);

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

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      newsletterMutation.mutate(email);
    }
  };

  return (
    <footer className="bg-card border-t border-border">
      {/* Newsletter Section */}
      <div className="py-12 bg-gradient-to-r from-primary/10 to-accent/10">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <h3 className="text-2xl font-bold mb-4">Stay in the Loop</h3>
            <p className="text-muted-foreground mb-6">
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
                data-testid="footer-newsletter-input"
              />
              <Button 
                type="submit" 
                className="pulse-glow"
                disabled={newsletterMutation.isPending}
                data-testid="footer-newsletter-submit"
              >
                {newsletterMutation.isPending ? "Signing Up..." : "Sign Up"}
              </Button>
            </form>
            <p className="text-xs text-muted-foreground mt-4">
              This form is protected by reCAPTCHA and the Google Privacy Policy and Terms of Service apply.
            </p>
          </div>
        </div>
      </div>

      {/* Payment Methods */}
      <div className="py-8 bg-background border-t border-border">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h4 className="text-lg font-semibold mb-6 flex items-center justify-center">
              <Shield className="mr-2 text-primary" size={20} />
              Secure Payment Options
            </h4>
            <div className="flex flex-wrap justify-center items-center gap-6 opacity-70 text-sm">
              <div className="flex items-center space-x-2">
                <CreditCard size={16} />
                <span>Apple Pay</span>
              </div>
              <div className="flex items-center space-x-2">
                <CreditCard size={16} />
                <span>Google Pay</span>
              </div>
              <div className="flex items-center space-x-2">
                <CreditCard size={16} />
                <span>Visa</span>
              </div>
              <div className="flex items-center space-x-2">
                <CreditCard size={16} />
                <span>Mastercard</span>
              </div>
              <div className="flex items-center space-x-2">
                <CreditCard size={16} />
                <span>American Express</span>
              </div>
              <div className="flex items-center space-x-2">
                <CreditCard size={16} />
                <span>JCB</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4">Secure checkout powered by Square</p>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="py-12">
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
              <p className="text-muted-foreground text-sm leading-relaxed mb-4">
                Professional LED lighting solutions and electrical components for contractors and businesses across Queensland.
              </p>
              
              {/* Business Details */}
              <div className="space-y-2 text-sm">
                <div className="flex items-start space-x-2">
                  <MapPin className="text-primary mt-0.5 flex-shrink-0" size={14} />
                  <div>
                    <p className="font-medium">Unit 13, 17 Indy court</p>
                    <p className="text-muted-foreground">Carrara, QLD 4211</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Phone className="text-primary flex-shrink-0" size={14} />
                  <a href="tel:(07) 5527 2888" className="text-primary hover:text-primary/80">
                    (07) 5527 2888
                  </a>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Mail className="text-primary flex-shrink-0" size={14} />
                  <a href="mailto:admin@efx.net.au" className="text-primary hover:text-primary/80">
                    admin@efx.net.au
                  </a>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Facebook className="text-primary flex-shrink-0" size={14} />
                  <a 
                    href="https://www.facebook.com/electronicfx/" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-primary hover:text-primary/80"
                  >
                    Follow on Facebook
                  </a>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h5 className="font-semibold mb-4">Quick Links</h5>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/" className="text-muted-foreground hover:text-primary transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/products" className="text-muted-foreground hover:text-primary transition-colors">
                    Products
                  </Link>
                </li>
                <li>
                  <Link href="/orders" className="text-muted-foreground hover:text-primary transition-colors">
                    My Orders
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="text-muted-foreground hover:text-primary transition-colors">
                    Shopping Cart
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="text-muted-foreground hover:text-primary transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-use" className="text-muted-foreground hover:text-primary transition-colors">
                    Terms of Use
                  </Link>
                </li>
              </ul>
            </div>

            {/* Support */}
            <div>
              <h5 className="font-semibold mb-4">Support</h5>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                    Order Tracking
                  </a>
                </li>
                <li>
                  <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                    Installation Guide
                  </a>
                </li>
                <li>
                  <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                    Technical Support
                  </a>
                </li>
                <li>
                  <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                    Returns & Warranty
                  </a>
                </li>
              </ul>
            </div>

            {/* Business Hours */}
            <div>
              <h5 className="font-semibold mb-4 flex items-center">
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

              <Button 
                className="w-full mt-4" 
                variant="outline"
                size="sm"
                onClick={() => window.open("https://www.google.com/maps/dir/?api=1&destination=Unit+13+17+Indy+court+Carrara+QLD+4211", "_blank")}
                data-testid="footer-directions-button"
              >
                <MapPin className="mr-2" size={14} />
                Get Directions
              </Button>
            </div>
          </div>

          <Separator className="my-8" />
          
          <div className="text-center text-sm text-muted-foreground">
            <p>&copy; {currentYear} Electronic FX Pty Ltd. All rights reserved. | Professional LED & Electrical Solutions</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
