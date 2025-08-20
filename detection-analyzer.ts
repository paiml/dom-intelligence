#!/usr/bin/env -S deno run --allow-net --allow-read --allow-write --allow-env

import * as colors from "https://deno.land/std@0.220.0/fmt/colors.ts";

/**
 * Idealista Bot Detection Analyzer
 * Reverse engineers detection mechanisms through systematic testing
 */

interface DetectionTest {
  name: string;
  description: string;
  headers: Record<string, string>;
  expected: 'block' | 'allow';
  result?: 'block' | 'allow' | 'error';
  responseCode?: number;
  responseHeaders?: Record<string, string>;
  challengeDetected?: boolean;
}

class IdealistaDetectionAnalyzer {
  private testUrl = "https://www.idealista.com/venta-viviendas/valencia-valencia/";
  private results: DetectionTest[] = [];

  /**
   * Run comprehensive detection analysis
   */
  async analyzeDetection(): Promise<void> {
    console.log(colors.bold(colors.blue("\n🔍 IDEALISTA BOT DETECTION ANALYSIS")));
    console.log("=" .repeat(80));
    console.log(colors.yellow("Reverse engineering detection mechanisms..."));

    const tests = this.generateDetectionTests();
    
    for (const [index, test] of tests.entries()) {
      console.log(colors.cyan(`\n[${index + 1}/${tests.length}] Testing: ${test.name}`));
      console.log(`   ${test.description}`);
      
      try {
        const result = await this.runDetectionTest(test);
        this.results.push(result);
        
        if (result.result === 'allow') {
          console.log(colors.green(`   ✅ BYPASSED - ${result.responseCode}`));
        } else if (result.result === 'block') {
          console.log(colors.red(`   ❌ BLOCKED - ${result.responseCode}`));
          if (result.challengeDetected) {
            console.log(colors.yellow(`   🛡️ Challenge page detected`));
          }
        } else {
          console.log(colors.gray(`   ⚠️ ERROR - ${result.responseCode}`));
        }

        // Human delay between tests
        await this.delay(2000, 4000);

      } catch (error) {
        console.log(colors.red(`   💥 FAILED: ${(error as Error).message}`));
        test.result = 'error';
        this.results.push(test);
      }
    }

    this.analyzeResults();
  }

  /**
   * Generate systematic detection tests
   */
  private generateDetectionTests(): DetectionTest[] {
    return [
      // Baseline: Real Chrome headers
      {
        name: "Real Chrome Baseline",
        description: "Actual Chrome 130 headers from manual browser",
        expected: 'allow',
        headers: {
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
          "Accept-Encoding": "gzip, deflate, br, zstd",
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
          "Cache-Control": "max-age=0",
          "Sec-Ch-Ua": '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
          "Sec-Ch-Ua-Mobile": "?0",
          "Sec-Ch-Ua-Platform": '"macOS"',
          "Sec-Fetch-Dest": "document",
          "Sec-Fetch-Mode": "navigate",
          "Sec-Fetch-Site": "none",
          "Sec-Fetch-User": "?1",
          "Upgrade-Insecure-Requests": "1",
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
        }
      },

      // Test: Minimal headers (common bot pattern)
      {
        name: "Minimal Headers",
        description: "Basic fetch headers only",
        expected: 'block',
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
        }
      },

      // Test: Missing Sec-Fetch headers
      {
        name: "No Sec-Fetch Headers", 
        description: "Chrome headers without Sec-Fetch-* (bot indicator)",
        expected: 'block',
        headers: {
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
        }
      },

      // Test: Wrong header order (randomized)
      {
        name: "Randomized Header Order",
        description: "Correct headers in non-browser order",
        expected: 'block',
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
          "Sec-Ch-Ua": '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
          "Sec-Fetch-Dest": "document",
          "Sec-Fetch-Mode": "navigate",
          "Sec-Fetch-Site": "none"
        }
      },

      // Test: Outdated Chrome version
      {
        name: "Outdated Chrome",
        description: "Old Chrome version (bot farms often use old versions)",
        expected: 'block',
        headers: {
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
          "Sec-Ch-Ua": '"Chromium";v="108", "Google Chrome";v="108"',
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36"
        }
      },

      // Test: Puppeteer default headers
      {
        name: "Puppeteer Default",
        description: "Default Puppeteer headers (known bot signature)",
        expected: 'block',
        headers: {
          "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/130.0.0.0 Safari/537.36"
        }
      },

      // Test: Spanish locale consistency  
      {
        name: "Spanish Locale",
        description: "Spanish-first locale (may reduce suspicion)",
        expected: 'allow',
        headers: {
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
          "Accept-Language": "es,es-ES;q=0.9,en;q=0.8",
          "Sec-Ch-Ua": '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
          "Sec-Ch-Ua-Mobile": "?0", 
          "Sec-Ch-Ua-Platform": '"Windows"',
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
        }
      },

      // Test: Mobile browser
      {
        name: "Mobile Chrome",
        description: "Mobile Chrome headers (different detection rules)",
        expected: 'allow',
        headers: {
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
          "Accept-Language": "es-ES,es;q=0.9",
          "Sec-Ch-Ua": '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
          "Sec-Ch-Ua-Mobile": "?1",
          "Sec-Ch-Ua-Platform": '"Android"',
          "User-Agent": "Mozilla/5.0 (Linux; Android 10; SM-G973F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"
        }
      },

      // Test: Firefox browser
      {
        name: "Firefox Browser",
        description: "Firefox headers (different fingerprint)",
        expected: 'allow',
        headers: {
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
          "Accept-Language": "es-ES,es;q=0.8,en-US;q=0.5,en;q=0.3",
          "Upgrade-Insecure-Requests": "1",
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:130.0) Gecko/20100101 Firefox/130.0"
        }
      }
    ];
  }

  /**
   * Execute individual detection test
   */
  private async runDetectionTest(test: DetectionTest): Promise<DetectionTest> {
    const headers = new Headers();
    
    // Set headers in specific order
    for (const [key, value] of Object.entries(test.headers)) {
      headers.set(key, value);
    }

    const response = await fetch(this.testUrl, {
      method: 'GET',
      headers,
      redirect: 'manual', // Don't follow redirects automatically
    });

    const result = { ...test };
    result.responseCode = response.status;
    result.responseHeaders = {};
    
    // Capture important response headers
    for (const [key, value] of response.headers.entries()) {
      if (['server', 'cf-ray', 'set-cookie', 'location'].includes(key.toLowerCase())) {
        result.responseHeaders[key] = value;
      }
    }

    // Analyze response
    if (response.status === 403) {
      result.result = 'block';
    } else if (response.status === 200) {
      // Check if it's actually the page or a challenge
      try {
        const text = await response.text();
        
        if (text.includes('cf-browser-verification') || 
            text.includes('checking your browser') ||
            text.includes('challenge') ||
            text.includes('captcha')) {
          result.result = 'block';
          result.challengeDetected = true;
        } else if (text.includes('valencia') && text.length > 10000) {
          // Looks like real content
          result.result = 'allow';
        } else {
          result.result = 'block';
        }
      } catch {
        result.result = 'error';
      }
    } else if (response.status >= 300 && response.status < 400) {
      // Redirect might be ok
      result.result = 'allow';
    } else {
      result.result = 'error';
    }

    return result;
  }

  /**
   * Analyze test results to identify patterns
   */
  private analyzeResults(): void {
    console.log(colors.bold(colors.blue("\n\n📊 DETECTION ANALYSIS RESULTS")));
    console.log("=" .repeat(80));

    const blocked = this.results.filter(r => r.result === 'block');
    const allowed = this.results.filter(r => r.result === 'allow'); 
    const errors = this.results.filter(r => r.result === 'error');

    console.log(colors.yellow("\n📈 Summary Statistics:"));
    console.log(`   Total Tests: ${this.results.length}`);
    console.log(`   Blocked: ${colors.red(blocked.length.toString())} (${((blocked.length/this.results.length)*100).toFixed(1)}%)`);
    console.log(`   Allowed: ${colors.green(allowed.length.toString())} (${((allowed.length/this.results.length)*100).toFixed(1)}%)`);
    console.log(`   Errors: ${colors.gray(errors.length.toString())} (${((errors.length/this.results.length)*100).toFixed(1)}%)`);

    // Analyze blocking patterns
    console.log(colors.red("\n🚫 Blocking Patterns Detected:"));
    blocked.forEach(test => {
      console.log(`   ❌ ${test.name}: ${test.responseCode} - ${test.challengeDetected ? 'Challenge' : 'Direct Block'}`);
    });

    // Identify successful bypasses
    if (allowed.length > 0) {
      console.log(colors.green("\n✅ Successful Bypasses:"));
      allowed.forEach(test => {
        console.log(`   ✅ ${test.name}: ${test.responseCode}`);
      });
    }

    // Generate recommendations
    console.log(colors.cyan("\n💡 Bypass Recommendations:"));
    
    if (allowed.length === 0) {
      console.log("   🔴 CRITICAL: No header combinations bypassed detection");
      console.log("   📋 Required: Browser automation with JavaScript execution");
      console.log("   🎯 Next step: Implement Puppeteer with stealth plugins");
    } else {
      console.log("   🟢 SUCCESS: Found working header combinations");
      const bestBypass = allowed[0];
      console.log(`   🎯 Recommended approach: ${bestBypass.name}`);
      console.log("   📋 Can use HTTP-only extraction");
    }

    // Specific detection insights
    console.log(colors.yellow("\n🔍 Detection Insights:"));
    
    const hasSecFetch = blocked.find(t => t.name === "No Sec-Fetch Headers");
    if (hasSecFetch) {
      console.log("   • Sec-Fetch-* headers are REQUIRED");
    }
    
    const hasPuppeteer = blocked.find(t => t.name === "Puppeteer Default");
    if (hasPuppeteer) {
      console.log("   • Puppeteer signatures are DETECTED");
    }
    
    const hasOrder = blocked.find(t => t.name === "Randomized Header Order");
    if (hasOrder) {
      console.log("   • Header ordering is VALIDATED");
    }

    const challengeCount = this.results.filter(r => r.challengeDetected).length;
    if (challengeCount > 0) {
      console.log(`   • Cloudflare challenges: ${challengeCount}/${this.results.length} tests`);
    }

    console.log(colors.bold(colors.green("\n🎯 Next Phase: Implement stealth browser solution")));
  }

  private async delay(minMs: number, maxMs: number): Promise<void> {
    const delay = Math.random() * (maxMs - minMs) + minMs;
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

// Execute detection analysis
if (import.meta.main) {
  try {
    const analyzer = new IdealistaDetectionAnalyzer();
    await analyzer.analyzeDetection();
    
    console.log(colors.bold(colors.blue("\n📋 Ready for Phase 2: Stealth Browser Implementation")));
    
  } catch (error) {
    console.error(colors.red(`Analysis failed: ${(error as Error).message}`));
    Deno.exit(1);
  }
}