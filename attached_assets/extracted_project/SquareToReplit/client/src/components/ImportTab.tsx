import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Upload,
  FileText,
  CheckCircle,
  AlertCircle
} from "lucide-react";

export default function ImportTab() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvData, setCsvData] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResults, setImportResults] = useState<any>(null);
  const [progress, setProgress] = useState({ current: 0, total: 0, percentage: 0 });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      toast({
        title: "Invalid File",
        description: "Please select a CSV file.",
        variant: "destructive",
      });
      return;
    }

    setCsvFile(file);
    
    // Parse CSV for preview
    const Papa = (await import('papaparse')).default;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setCsvData(results.data.slice(0, 10)); // Show first 10 rows for preview
      },
      error: (error) => {
        toast({
          title: "Parse Error",
          description: `Failed to parse CSV: ${error.message}`,
          variant: "destructive",
        });
      }
    });
  };

  const handleImport = async () => {
    if (!csvFile) return;

    setIsProcessing(true);
    setImportResults(null);
    setProgress({ current: 0, total: 0, percentage: 0 });
    
    const Papa = (await import('papaparse')).default;

    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const allProducts = results.data;
        const BATCH_SIZE = 200;
        const totalBatches = Math.ceil(allProducts.length / BATCH_SIZE);
        
        setProgress({ current: 0, total: totalBatches, percentage: 0 });

        let aggregatedResults = {
          processed: 0,
          created: 0,
          updated: 0,
          categoriesCreated: 0,
          errors: [] as string[]
        };

        try {
          // Process in batches
          for (let i = 0; i < totalBatches; i++) {
            const start = i * BATCH_SIZE;
            const end = Math.min(start + BATCH_SIZE, allProducts.length);
            const batch = allProducts.slice(start, end);
            
            try {
              console.log(`Processing batch ${i + 1}/${totalBatches} with ${batch.length} products`);
              const batchResponse = await apiRequest("POST", "/api/products/import", {
                products: batch
              });
              
              console.log(`Batch ${i + 1} response:`, batchResponse);
              
              // Unwrap response data properly (apiRequest returns wrapped response)
              const payload = (batchResponse && batchResponse.data) ? batchResponse.data : batchResponse;
              console.log(`Batch ${i + 1} payload:`, payload);
              
              // Aggregate results (handle undefined values safely)
              aggregatedResults.processed += Number(payload.processed ?? 0);
              aggregatedResults.created += Number(payload.created ?? 0);
              aggregatedResults.updated += Number(payload.updated ?? 0);
              aggregatedResults.categoriesCreated += Number(payload.categoriesCreated ?? 0);
              aggregatedResults.errors.push(...(payload.errors ?? []));
              
              // Update progress
              const currentBatch = i + 1;
              const percentage = Math.round((currentBatch / totalBatches) * 100);
              setProgress({ current: currentBatch, total: totalBatches, percentage });
              
            } catch (batchError) {
              console.error(`Batch ${i + 1} error:`, batchError);
              aggregatedResults.errors.push(`Batch ${i + 1} failed: ${batchError instanceof Error ? batchError.message : "Unknown error"}`);
            }
          }
          
          // Set final results
          setImportResults(aggregatedResults);
          
          // Show completion toast
          if (aggregatedResults.errors.length === 0) {
            toast({
              title: "Import Complete",
              description: `Successfully processed ${aggregatedResults.processed} products in ${totalBatches} batches.`,
            });
          } else {
            toast({
              title: "Import Complete with Errors",
              description: `Processed ${aggregatedResults.processed} products with ${aggregatedResults.errors.length} errors.`,
              variant: "destructive",
            });
          }
          
          // Refresh products data
          queryClient.invalidateQueries({ queryKey: ["/api/products"] });
          queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
          
        } catch (error) {
          console.error('Import error:', error);
          
          // Check for specific error types
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          const isPayloadError = errorMessage.includes("413") || errorMessage.includes("too large");
          
          toast({
            title: "Import Failed",
            description: isPayloadError 
              ? "File too large. The chunked import failed. Please try splitting your CSV into smaller files." 
              : "Failed to import products. Please try again.",
            variant: "destructive",
          });
        } finally {
          setIsProcessing(false);
          setProgress({ current: 0, total: 0, percentage: 0 });
        }
      }
    });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Import Products from CSV</h2>
      
      {/* File Upload */}
      <Card className="led-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="text-primary" size={24} />
            Upload CSV File
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              <p>Upload a CSV file exported from Square or any other system. Expected columns:</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li><strong>Item Name</strong> - Product name</li>
                <li><strong>Variation Name</strong> - Product variation (optional)</li>
                <li><strong>SKU</strong> - Product SKU (optional)</li>
                <li><strong>Description</strong> - Product description (optional)</li>
                <li><strong>Categories</strong> - Category name (will be created if needed)</li>
                <li><strong>Price</strong> - Product price</li>
                <li><strong>Sellable</strong> - Y/N for active products (optional)</li>
              </ul>
            </div>
            
            <div className="flex items-center gap-4">
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                className="flex items-center gap-2"
                data-testid="select-csv-file"
              >
                <FileText size={16} />
                {csvFile ? csvFile.name : "Select CSV File"}
              </Button>
              
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              {csvFile && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  <CheckCircle size={12} />
                  File loaded
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* CSV Preview */}
      {csvData.length > 0 && (
        <Card className="led-border">
          <CardHeader>
            <CardTitle>Preview (First 10 rows)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-border text-sm">
                <thead>
                  <tr className="bg-muted">
                    <th className="border border-border p-2 text-left">Item Name</th>
                    <th className="border border-border p-2 text-left">Variation</th>
                    <th className="border border-border p-2 text-left">SKU</th>
                    <th className="border border-border p-2 text-left">Price</th>
                    <th className="border border-border p-2 text-left">Categories</th>
                  </tr>
                </thead>
                <tbody>
                  {csvData.slice(0, 5).map((row: any, index: number) => (
                    <tr key={index} className="hover:bg-muted/50">
                      <td className="border border-border p-2">
                        {row["Item Name"] || row["name"] || ""}
                      </td>
                      <td className="border border-border p-2">
                        {row["Variation Name"] || ""}
                      </td>
                      <td className="border border-border p-2">
                        {row["SKU"] || ""}
                      </td>
                      <td className="border border-border p-2">
                        {row["Price"] || ""}
                      </td>
                      <td className="border border-border p-2">
                        {row["Categories"] || ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Import Actions */}
      {csvFile && (
        <Card className="led-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold mb-1">Ready to Import</h3>
                <p className="text-sm text-muted-foreground">
                  This will process all rows in your CSV file and create products and categories as needed.
                </p>
              </div>
              <Button
                onClick={handleImport}
                disabled={isProcessing}
                className="flex items-center gap-2"
                data-testid="import-products-button"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
                    {progress.total > 0 ? `Processing batch ${progress.current}/${progress.total}` : "Processing..."}
                  </>
                ) : (
                  <>
                    <CheckCircle size={16} />
                    Import Products
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Progress Display */}
      {isProcessing && progress.total > 0 && (
        <Card className="led-border">
          <CardContent className="pt-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">Import Progress</h3>
                <span className="text-sm text-muted-foreground">
                  Batch {progress.current} of {progress.total}
                </span>
              </div>
              <Progress value={progress.percentage} className="h-2" />
              <p className="text-sm text-muted-foreground text-center">
                {progress.percentage}% complete
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Import Results */}
      {importResults && (
        <Card className="led-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="text-green-500" size={24} />
              Import Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="flex justify-between">
                <span>Products processed:</span>
                <span className="font-semibold">{importResults.processed}</span>
              </p>
              <p className="flex justify-between">
                <span>Products created:</span>
                <span className="font-semibold text-green-600">{importResults.created}</span>
              </p>
              <p className="flex justify-between">
                <span>Products updated:</span>
                <span className="font-semibold text-blue-600">{importResults.updated}</span>
              </p>
              <p className="flex justify-between">
                <span>Categories created:</span>
                <span className="font-semibold text-purple-600">{importResults.categoriesCreated}</span>
              </p>
              {importResults.errors?.length > 0 && (
                <div className="mt-4">
                  <p className="flex items-center gap-2 text-destructive">
                    <AlertCircle size={16} />
                    {importResults.errors.length} errors occurred
                  </p>
                  <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                    {importResults.errors.slice(0, 5).map((error: string, index: number) => (
                      <li key={index}>• {error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}