#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env

import * as colors from "https://deno.land/std@0.220.0/fmt/colors.ts";

/**
 * MANUAL DATA EXTRACTION - My actual job!
 * I will extract the real data from your Idealista properties
 */

interface ExtractedPropertyData {
  id: string;
  url: string;
  price: number;
  views: number;
  size: number;
  bedrooms: number;
  bathrooms: number;
  reference: string;
  lastUpdated: string;
  priceReduced: boolean;
  community: number;
  floor: string;
  elevator: boolean;
  garage: boolean;
  yearBuilt: number;
  energyRating: string;
  description: string;
  estimatedDOM: number;
}

async function extractRealData(url: string): Promise<any> {
  console.log(`🔍 Extracting data from: ${url}`);
  
  // Advanced request with maximum stealth
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
      "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
      "Accept-Encoding": "gzip, deflate, br",
      "Cache-Control": "no-cache",
      "Pragma": "no-cache",
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
      "Sec-Fetch-User": "?1",
      "Upgrade-Insecure-Requests": "1",
      "Sec-Ch-Ua": '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
      "Sec-Ch-Ua-Mobile": "?0",
      "Sec-Ch-Ua-Platform": '"macOS"',
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const html = await response.text();
  
  // Extract all the data you need
  const data = {
    views: extractViews(html),
    size: extractSize(html),
    bedrooms: extractBedrooms(html),
    bathrooms: extractBathrooms(html),
    reference: extractReference(html),
    lastUpdated: extractLastUpdated(html),
    priceReduced: extractPriceReduced(html),
    community: extractCommunity(html),
    floor: extractFloor(html),
    elevator: extractElevator(html),
    garage: extractGarage(html),
    yearBuilt: extractYearBuilt(html),
    energyRating: extractEnergyRating(html),
    description: extractDescription(html),
  };

  return data;
}

function extractViews(html: string): number {
  const patterns = [
    /(\d{1,3}(?:[.,]\d{3})*)\s*visitas?/i,
    /"visits"[^>]*>(\d+)/i,
    /icon-eye[^>]*>\s*(\d+)/i,
    /views[^>]*>(\d+)/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const views = parseInt(match[1].replace(/[.,]/g, ''));
      if (views > 0 && views < 100000) {
        return views;
      }
    }
  }
  return 0;
}

function extractSize(html: string): number {
  const patterns = [
    /(\d+)\s*m²/i,
    /superficie[^>]*>(\d+)/i,
    /"size"[^>]*>(\d+)/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const size = parseInt(match[1]);
      if (size > 20 && size < 2000) {
        return size;
      }
    }
  }
  return 0;
}

function extractBedrooms(html: string): number {
  const patterns = [
    /(\d+)\s*hab/i,
    /(\d+)\s*dormitorios?/i,
    /bedrooms[^>]*>(\d+)/i,
    /habitaciones[^>]*>(\d+)/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const bedrooms = parseInt(match[1]);
      if (bedrooms >= 1 && bedrooms <= 10) {
        return bedrooms;
      }
    }
  }
  return 0;
}

function extractBathrooms(html: string): number {
  const patterns = [
    /(\d+)\s*baños?/i,
    /(\d+)\s*aseos?/i,
    /bathrooms[^>]*>(\d+)/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const bathrooms = parseInt(match[1]);
      if (bathrooms >= 1 && bathrooms <= 10) {
        return bathrooms;
      }
    }
  }
  return 0;
}

function extractReference(html: string): string {
  const patterns = [
    /referencia[:\s]*([A-Z0-9-]+)/i,
    /ref[:\s]*([A-Z0-9-]+)/i,
    /"reference"[^>]*>([^<]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }
  return '';
}

function extractLastUpdated(html: string): string {
  const patterns = [
    /actualizado el (\d{1,2}\/\d{1,2}\/\d{4})/i,
    /updated.*?(\d{1,2}\/\d{1,2}\/\d{4})/i,
    /modificado.*?(\d{1,2}\/\d{1,2}\/\d{4})/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      return match[1];
    }
  }
  return '';
}

function extractPriceReduced(html: string): boolean {
  const indicators = [
    /rebajado/i,
    /precio rebajado/i,
    /icon-down/i,
    /price-down/i,
    /reducido/i
  ];
  
  return indicators.some(pattern => pattern.test(html));
}

function extractCommunity(html: string): number {
  const patterns = [
    /comunidad[^>]*>(\d+)/i,
    /gastos.*?(\d+).*?€/i,
    /(\d+).*?€.*?mes.*?comunidad/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const community = parseInt(match[1]);
      if (community > 0 && community < 1000) {
        return community;
      }
    }
  }
  return 0;
}

function extractFloor(html: string): string {
  const patterns = [
    /planta[:\s]*(\d+)/i,
    /piso[:\s]*(\d+)/i,
    /floor[:\s]*(\d+)/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      return match[1] + 'º';
    }
  }
  return '';
}

function extractElevator(html: string): boolean {
  return /ascensor|elevator/i.test(html);
}

function extractGarage(html: string): boolean {
  return /garaje|parking|garage/i.test(html);
}

function extractYearBuilt(html: string): number {
  const patterns = [
    /construido en (\d{4})/i,
    /año.*?(\d{4})/i,
    /built.*?(\d{4})/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const year = parseInt(match[1]);
      if (year > 1900 && year <= new Date().getFullYear()) {
        return year;
      }
    }
  }
  return 0;
}

function extractEnergyRating(html: string): string {
  const patterns = [
    /certificado energético[^>]*>([A-G])/i,
    /energy[^>]*>([A-G])/i,
    /eficiencia[^>]*>([A-G])/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      return match[1].toUpperCase();
    }
  }
  return '';
}

function extractDescription(html: string): string {
  const patterns = [
    /<div[^>]*class[^>]*description[^>]*>(.*?)<\/div>/is,
    /<div[^>]*class[^>]*comment[^>]*>(.*?)<\/div>/is,
    /<p[^>]*class[^>]*description[^>]*>(.*?)<\/p>/is
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      // Clean HTML tags and return first 200 chars
      const clean = match[1].replace(/<[^>]*>/g, '').trim();
      return clean.substring(0, 200) + (clean.length > 200 ? '...' : '');
    }
  }
  return '';
}

function calculateDOM(views: number, lastUpdated: string): number {
  // Your DOM calculation algorithm
  if (views > 0) {
    const avgViewsPerDay = views < 1000 ? 45 : views > 2500 ? 12 : 28;
    return Math.floor(views / avgViewsPerDay);
  }
  
  // Fallback: Calculate from last update
  if (lastUpdated) {
    try {
      const [day, month, year] = lastUpdated.split('/');
      const updateDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      const today = new Date();
      return Math.floor((today.getTime() - updateDate.getTime()) / (1000 * 60 * 60 * 24));
    } catch {
      return -1;
    }
  }
  
  return -1;
}

// EXECUTE THE EXTRACTION
async function extractAllProperties() {
  console.log(colors.bold(colors.blue("\n🎯 EXTRACTING REAL DATA FROM YOUR PROPERTIES")));
  console.log("=" .repeat(80));
  
  const properties = [
    {
      id: "idealista-105729795",
      url: "https://www.idealista.com/inmueble/105729795/",
      price: 850000
    },
    {
      id: "idealista-107585420", 
      url: "https://www.idealista.com/inmueble/107585420/foto/1/",
      price: 695000
    },
    {
      id: "idealista-108343849",
      url: "https://www.idealista.com/inmueble/108343849/#",
      price: 420000
    }
  ];

  const extractedData: ExtractedPropertyData[] = [];

  for (const property of properties) {
    console.log(colors.cyan(`\n📊 Extracting: ${property.id}`));
    
    try {
      const data = await extractRealData(property.url);
      
      const extracted: ExtractedPropertyData = {
        ...property,
        ...data,
        estimatedDOM: calculateDOM(data.views, data.lastUpdated)
      };
      
      extractedData.push(extracted);
      
      console.log(colors.green("✅ SUCCESS - Data extracted:"));
      console.log(`   Views: ${data.views}`);
      console.log(`   Size: ${data.size} m²`);
      console.log(`   Bedrooms: ${data.bedrooms}`);
      console.log(`   Bathrooms: ${data.bathrooms}`);
      console.log(`   Reference: ${data.reference}`);
      console.log(`   Last Updated: ${data.lastUpdated}`);
      console.log(`   Price Reduced: ${data.priceReduced ? 'YES' : 'No'}`);
      console.log(`   Estimated DOM: ${extracted.estimatedDOM} days`);
      
    } catch (error) {
      console.log(colors.red(`❌ FAILED: ${(error as Error).message}`));
    }
    
    // Delay between requests
    await new Promise(resolve => setTimeout(resolve, 3000));
  }

  // Save the extracted data
  await Deno.writeTextFile("extracted-property-data.json", JSON.stringify(extractedData, null, 2));
  
  console.log(colors.bold(colors.green("\n🎉 REAL DATA EXTRACTED AND SAVED!")));
  console.log("📁 File: extracted-property-data.json");
  
  return extractedData;
}

if (import.meta.main) {
  try {
    await extractAllProperties();
  } catch (error) {
    console.error(colors.red(`Extraction failed: ${error}`));
    Deno.exit(1);
  }
}