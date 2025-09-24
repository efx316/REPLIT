import { db } from "../server/db";
import { products } from "../shared/schema";
import { eq, sql, and, isNull } from "drizzle-orm";

interface VariantGroup {
  baseName: string;
  products: Array<{
    id: string;
    name: string;
    sku: string;
    price: string;
    kelvinValue?: string;
    voltageValue?: string;
  }>;
}

// Extract kelvin value from product name
function extractKelvinValue(name: string): string | null {
  const kelvinMatch = name.match(/(\d+)K/);
  return kelvinMatch ? kelvinMatch[1] + "K" : null;
}

// Extract voltage value from product name
function extractVoltageValue(name: string): string | null {
  const voltageMatch = name.match(/(\d+)V(DC|AC)?/);
  return voltageMatch ? voltageMatch[1] + "V" : null;
}

// Get base name by removing kelvin and voltage suffixes
function getBaseName(name: string): string {
  return name
    .replace(/\s*-?\s*(WHITE\s*)?\d+K/gi, '') // Remove kelvin (e.g., "WHITE 3000K", "4000K")
    .replace(/\s*-?\s*\d+V(DC|AC)?/gi, '') // Remove voltage (e.g., "24VDC", "12V")
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();
}

// Check if products only differ by kelvin values
function areOnlyKelvinVariants(products: any[]): boolean {
  // All products must have kelvin values
  const kelvinValues = products.map(p => extractKelvinValue(p.name)).filter(Boolean);
  if (kelvinValues.length !== products.length) return false;
  
  // Must have different kelvin values
  const uniqueKelvinValues = new Set(kelvinValues);
  if (uniqueKelvinValues.size <= 1) return false;
  
  // Check that removing kelvin values results in identical base names
  const baseNames = products.map(p => getBaseName(p.name));
  const uniqueBaseNames = new Set(baseNames);
  
  return uniqueBaseNames.size === 1;
}

function areOnlyVoltageVariants(products: any[]): boolean {
  // All products must have voltage values
  const voltageValues = products.map(p => extractVoltageValue(p.name)).filter(Boolean);
  if (voltageValues.length !== products.length) return false;
  
  // Must have different voltage values
  const uniqueVoltageValues = new Set(voltageValues);
  if (uniqueVoltageValues.size <= 1) return false;
  
  // Check that removing voltage values results in identical base names
  const baseNames = products.map(p => getBaseName(p.name));
  const uniqueBaseNames = new Set(baseNames);
  
  return uniqueBaseNames.size === 1;
}

async function consolidateVariants() {
  console.log("Starting product variant consolidation...");
  
  // Get all active products
  const allProducts = await db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), isNull(products.parentProductId)));
  
  console.log(`Found ${allProducts.length} active products to analyze`);
  
  // Group products by base name (with kelvin/voltage stripped)
  const productGroups = new Map<string, any[]>();
  
  for (const product of allProducts) {
    const baseName = getBaseName(product.name);
    const group = productGroups.get(baseName) || [];
    group.push(product);
    productGroups.set(baseName, group);
  }
  
  // Find groups with multiple products (potential variants)
  const variantCandidates = Array.from(productGroups.entries())
    .filter(([baseName, products]) => products.length > 1);
  
  console.log(`Found ${variantCandidates.length} product groups with potential variants`);
  
  // Process kelvin variants
  let kelvinConsolidations = 0;
  let voltageConsolidations = 0;
  
  for (const [groupName, groupProducts] of variantCandidates) {
    console.log(`\nAnalyzing group: "${groupName}" (${groupProducts.length} products)`);
    
    // Check if this group represents kelvin variants
    if (areOnlyKelvinVariants(groupProducts)) {
      console.log(`  → Consolidating as kelvin variants`);
      
      // Sort by kelvin value to determine master (lowest kelvin = master)
      const sortedProducts = groupProducts.sort((a, b) => {
        const kelvinA = parseInt(extractKelvinValue(a.name) || "9999");
        const kelvinB = parseInt(extractKelvinValue(b.name) || "9999");
        return kelvinA - kelvinB;
      });
      
      const masterProduct = sortedProducts[0];
      const variantProducts = sortedProducts.slice(1);
      
      // Update master product name to base name
      const baseName = getBaseName(masterProduct.name);
      await db
        .update(products)
        .set({ 
          name: baseName,
          isVariant: false,
          sortOrder: 0
        })
        .where(eq(products.id, masterProduct.id));
      
      // Convert other products to variants
      for (let i = 0; i < variantProducts.length; i++) {
        const variant = variantProducts[i];
        const kelvinValue = extractKelvinValue(variant.name);
        
        await db
          .update(products)
          .set({
            parentProductId: masterProduct.id,
            variantType: "kelvin",
            isVariant: true,
            sortOrder: i + 1,
            attributes: sql`COALESCE(attributes, '{}')::jsonb || ${JSON.stringify({ kelvinValue: kelvinValue })}::jsonb`
          })
          .where(eq(products.id, variant.id));
        
        console.log(`    → Converted "${variant.name}" to kelvin variant (${kelvinValue})`);
      }
      
      // Add kelvin value to master product attributes too
      const masterKelvin = extractKelvinValue(masterProduct.name);
      if (masterKelvin) {
        await db
          .update(products)
          .set({
            attributes: sql`COALESCE(attributes, '{}')::jsonb || ${JSON.stringify({ kelvinValue: masterKelvin })}::jsonb`
          })
          .where(eq(products.id, masterProduct.id));
      }
      
      kelvinConsolidations++;
    }
    
    // Check if this group represents voltage variants
    else if (areOnlyVoltageVariants(groupProducts)) {
      console.log(`  → Consolidating as voltage variants`);
      
      // Sort by voltage value to determine master (lower voltage = master)
      const sortedProducts = groupProducts.sort((a, b) => {
        const voltageA = parseInt(extractVoltageValue(a.name) || "999");
        const voltageB = parseInt(extractVoltageValue(b.name) || "999");
        return voltageA - voltageB;
      });
      
      const masterProduct = sortedProducts[0];
      const variantProducts = sortedProducts.slice(1);
      
      // Update master product name to base name
      const baseName = getBaseName(masterProduct.name);
      await db
        .update(products)
        .set({ 
          name: baseName,
          isVariant: false,
          sortOrder: 0
        })
        .where(eq(products.id, masterProduct.id));
      
      // Convert other products to variants
      for (let i = 0; i < variantProducts.length; i++) {
        const variant = variantProducts[i];
        const voltageValue = extractVoltageValue(variant.name);
        
        await db
          .update(products)
          .set({
            parentProductId: masterProduct.id,
            variantType: "voltage",
            isVariant: true,
            sortOrder: i + 1,
            attributes: sql`COALESCE(attributes, '{}')::jsonb || ${JSON.stringify({ voltageValue: voltageValue })}::jsonb`
          })
          .where(eq(products.id, variant.id));
        
        console.log(`    → Converted "${variant.name}" to voltage variant (${voltageValue})`);
      }
      
      // Add voltage value to master product attributes too
      const masterVoltage = extractVoltageValue(masterProduct.name);
      if (masterVoltage) {
        await db
          .update(products)
          .set({
            attributes: sql`COALESCE(attributes, '{}')::jsonb || ${JSON.stringify({ voltageValue: masterVoltage })}::jsonb`
          })
          .where(eq(products.id, masterProduct.id));
      }
      
      voltageConsolidations++;
    } else {
      console.log(`  → Skipping: Not kelvin or voltage variants`);
    }
  }
  
  console.log(`\n✅ Consolidation complete!`);
  console.log(`   Kelvin variant groups consolidated: ${kelvinConsolidations}`);
  console.log(`   Voltage variant groups consolidated: ${voltageConsolidations}`);
  console.log(`   Total variant groups: ${kelvinConsolidations + voltageConsolidations}`);
}

// Run the consolidation
consolidateVariants()
  .then(() => {
    console.log("Variant consolidation finished successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Error during variant consolidation:", error);
    process.exit(1);
  });