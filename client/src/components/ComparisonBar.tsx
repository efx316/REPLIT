import { Button } from "@/components/ui/button";
import { useComparison } from "@/contexts/ComparisonContext";
import { X, GitCompare } from "lucide-react";
import { Link } from "wouter";

export default function ComparisonBar() {
  const { comparisonProducts, removeFromComparison, clearComparison } = useComparison();

  if (comparisonProducts.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg z-40 led-border">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <GitCompare className="text-primary" size={20} />
              <span className="font-semibold">
                Compare Products ({comparisonProducts.length}/4)
              </span>
            </div>
            
            <div className="flex gap-2 overflow-x-auto max-w-2xl">
              {comparisonProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center gap-2 bg-secondary px-3 py-1 rounded-md flex-shrink-0"
                >
                  <span className="text-sm truncate max-w-[150px]">
                    {product.name}
                  </span>
                  <button
                    onClick={() => removeFromComparison(product.id)}
                    className="hover:text-destructive transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={clearComparison}
            >
              Clear All
            </Button>
            <Link href="/compare">
              <Button
                size="sm"
                className="glow-effect"
                disabled={comparisonProducts.length < 2}
              >
                <GitCompare className="mr-2" size={16} />
                Compare Now
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
