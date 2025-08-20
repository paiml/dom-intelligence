# Idealista Programmatic Access Methods

## Current Situation
Idealista uses CloudFlare or similar bot protection that blocks simple HTTP requests with 403 Forbidden responses. This affects our DOM Intelligence system.

## Working Approaches

### 1. **Official API** (Best Option)
- Idealista has an official API for partners/businesses
- Requires registration and approval
- Provides structured data legally
- URL: https://developers.idealista.com/
- Limitations: Requires business account, may have costs

### 2. **Browser Automation** (Technical Solution)
```typescript
// Example with Puppeteer/Playwright
import { chromium } from 'playwright';

const browser = await chromium.launch({
  headless: false, // Sometimes needed to bypass detection
  args: [
    '--disable-blink-features=AutomationControlled',
    '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64)...'
  ]
});

// Additional techniques:
// - Random delays between actions
// - Mouse movements simulation
// - Viewport randomization
// - Proxy rotation
```

### 3. **Mobile App API** (Gray Area)
- Mobile apps often use different APIs
- Less protected than web version
- Requires reverse engineering the app
- Risk: May violate ToS

### 4. **Residential Proxies + Headers**
```typescript
// Enhanced request with residential proxy
const response = await fetch(url, {
  headers: {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)...',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    'Accept-Encoding': 'gzip, deflate, br',
    'DNT': '1',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Cache-Control': 'max-age=0',
    // Cookie handling required
  },
  // Use residential proxy
  agent: new HttpsProxyAgent('http://residential-proxy:port')
});
```

### 5. **Session Management**
- Maintain cookies across requests
- Handle JavaScript challenges
- Solve CAPTCHAs (2captcha, Anti-captcha services)

## Detection Evasion Techniques

1. **Request Patterns**
   - Random delays (2-10 seconds between requests)
   - Mimic human browsing (view multiple pages)
   - Respect robots.txt officially

2. **Browser Fingerprinting**
   - Rotate user agents
   - Vary screen resolutions
   - Change timezone/language settings
   - WebGL/Canvas fingerprint spoofing

3. **Network Layer**
   - Residential proxies (not datacenter)
   - Different IP per session
   - DNS over HTTPS

## Legal & Ethical Considerations

⚠️ **Important**: 
- Always check Terms of Service
- Respect rate limits
- Consider official API first
- EU/Spanish data protection laws apply
- Scraping publicly available data is generally legal, but aggressive scraping can be considered a DoS attack

## Recommended Implementation

For production use with Idealista:

1. **First**: Apply for official API access
2. **Fallback**: Use Playwright with stealth plugins
3. **Scale**: Implement distributed crawling with residential proxies
4. **Monitor**: Track detection rates and adjust strategies

## Example Enhanced Extractor

```typescript
import { chromium, Browser, Page } from 'playwright';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

export class EnhancedIdealistaExtractor {
  private browser: Browser;
  
  async initialize() {
    this.browser = await chromium.launch({
      headless: false,
      args: ['--disable-blink-features=AutomationControlled']
    });
  }
  
  async extractWithBrowser(url: string): Promise<DOMData> {
    const page = await this.browser.newPage();
    
    // Add stealth behaviors
    await page.route('**/*', route => {
      route.continue({
        headers: {
          ...route.request().headers(),
          'Accept-Language': 'es-ES,es;q=0.9'
        }
      });
    });
    
    // Random delay
    await page.waitForTimeout(Math.random() * 3000 + 2000);
    
    await page.goto(url, { 
      waitUntil: 'networkidle',
      timeout: 30000 
    });
    
    // Extract data from loaded page
    const data = await page.evaluate(() => {
      // DOM extraction logic here
      return {
        datePublished: document.querySelector('...')?.textContent,
        // etc.
      };
    });
    
    await page.close();
    return processData(data);
  }
}
```

## Success Rates by Method

| Method | Success Rate | Speed | Legal Risk | Cost |
|--------|-------------|-------|------------|------|
| Official API | 100% | Fast | None | €€€ |
| Playwright + Stealth | 70-90% | Slow | Low | € |
| Residential Proxies | 60-80% | Medium | Low | €€ |
| Direct HTTP | 0% | Fast | None | Free |
| Mobile API | 80-90% | Fast | Medium | Free |

## Conclusion

Idealista doesn't completely prevent programmatic access, but they make it challenging enough that:
1. Official API is preferred for legitimate businesses
2. Browser automation works but requires maintenance
3. Simple HTTP requests (like our current implementation) are blocked

The most sustainable approach is combining official API access for Idealista with our current extractors for other portals.