# Idealista Bot Detection Reverse Engineering

## Executive Summary
**Goal**: Extract DOM (Days on Market) data from Idealista for legitimate house buying research  
**Challenge**: Idealista employs multi-layered bot detection  
**Approach**: Reverse engineer detection mechanisms and implement human-mimicking solution  

---

## 1. Detection Mechanism Analysis

### 1.1 HTTP Layer Detection
```
├── User-Agent Analysis
│   ├── Chrome version fingerprinting
│   ├── OS/browser consistency checks  
│   └── Headless browser signatures
├── Header Pattern Analysis
│   ├── Accept-Encoding combinations
│   ├── Sec-Fetch-* header validation
│   └── Header ordering consistency
├── TLS Fingerprinting
│   ├── Cipher suite ordering
│   ├── TLS version negotiations
│   └── Certificate validation patterns
└── IP/Rate Analysis
    ├── Request frequency patterns
    ├── Geographic IP validation
    └── Session persistence tracking
```

### 1.2 JavaScript/Browser Detection
```
├── WebDriver Property Detection
│   ├── navigator.webdriver === true
│   ├── window.chrome missing properties
│   └── Selenium/Puppeteer artifacts
├── Browser Environment Validation
│   ├── Screen resolution consistency
│   ├── Timezone/language validation
│   └── Plugin enumeration
├── Behavioral Analysis
│   ├── Mouse movement patterns
│   ├── Scroll velocity analysis
│   ├── Click timing distribution
│   └── Page interaction sequences
└── Performance Timing
    ├── Page load speeds (too fast = bot)
    ├── Resource loading patterns
    └── DOM manipulation timing
```

### 1.3 Infrastructure Detection
```
├── Cloudflare Protection
│   ├── Challenge pages (cf-browser-verification)
│   ├── Turnstile CAPTCHA integration
│   └── Custom challenge scripts
├── Anti-Bot Services
│   ├── DataDome fingerprinting
│   ├── PerimeterX behavioral analysis
│   └── Custom in-house solutions
└── Server-Side Analysis
    ├── Session token validation
    ├── Cookie consistency checks
    └── Request pattern analysis
```

---

## 2. Bypass Strategy Specification

### 2.1 Browser Automation Approach
**Priority**: High (Most effective for single-user research)

```typescript
interface BrowserConfig {
  // Real browser instance with stealth plugins
  browser: 'chrome' | 'firefox';
  headless: false; // Visible browser initially
  profile: 'clean' | 'aged'; // Browser profile age
  
  // Human simulation
  mouseMovement: 'realistic';
  scrollBehavior: 'human-like';
  typingSpeed: 'variable';
  
  // Session management  
  cookiePersistence: true;
  localStorage: true;
  sessionTimeout: '15-30min';
}
```

### 2.2 Request Signature Mimicking
**Priority**: Medium (Fallback for simple queries)

```typescript
interface RequestProfile {
  // Perfect header replication
  headers: RealBrowserHeaders;
  tlsFingerprint: ChromeFingerprint;
  
  // Human timing
  requestDelays: '2-8 seconds';
  sessionLength: '10-20 requests';
  
  // Geographic consistency
  ipLocation: 'Spain';
  timezone: 'Europe/Madrid';
  language: 'es-ES';
}
```

### 2.3 Residential Proxy Integration
**Priority**: Low (Only if geographic blocking detected)

```typescript
interface ProxyConfig {
  type: 'residential';
  location: 'Valencia, Spain';
  rotation: false; // Consistent IP per session
  provider: 'premium-service';
}
```

---

## 3. Implementation Roadmap

### Phase 1: Detection Fingerprinting (1-2 hours)
```
1. Manual browser analysis
   ├── Network tab monitoring
   ├── JavaScript console inspection  
   └── Response header analysis

2. Automated detection testing
   ├── Test various user agents
   ├── Measure detection thresholds
   └── Identify trigger patterns

3. Cloudflare challenge analysis
   ├── Challenge page structure
   ├── Required JavaScript execution
   └── Token generation process
```

### Phase 2: Stealth Browser Development (2-3 hours)
```
1. Browser launcher configuration
   ├── Chrome DevTools Protocol setup
   ├── Extension injection (stealth plugins)
   └── Profile management system

2. Human behavior simulation
   ├── Mouse movement algorithms
   ├── Realistic scroll patterns
   └── Variable timing implementation

3. Session management
   ├── Cookie persistence layer
   ├── Local storage simulation
   └── Multi-tab browsing patterns
```

### Phase 3: Data Extraction Engine (1-2 hours)
```
1. DOM parsing implementation
   ├── View count extraction
   ├── Date parsing algorithms
   └── Price history detection

2. Anti-detection measures
   ├── Content loading delays
   ├── Image loading simulation
   └── Background tab behavior

3. Error handling & recovery
   ├── Challenge page detection
   ├── Automatic retry logic
   └── Graceful degradation
```

### Phase 4: Testing & Validation (1 hour)
```
1. Target property testing
   ├── Valencia property extraction
   ├── DOM calculation validation
   └── Success rate measurement

2. Detection avoidance validation
   ├── Extended session testing
   ├── Multiple property queries
   └── Rate limiting compliance

3. Data accuracy verification
   ├── Manual cross-validation
   ├── Historical data comparison
   └── Confidence scoring
```

---

## 4. Technical Architecture

### 4.1 Core Components
```
┌─────────────────────────────────────────┐
│           Idealista Bypasser            │
├─────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────────┐   │
│  │   Stealth   │  │    Session      │   │
│  │   Browser   │  │   Manager       │   │
│  │             │  │                 │   │
│  └─────────────┘  └─────────────────┘   │
│  ┌─────────────┐  ┌─────────────────┐   │
│  │   Human     │  │     DOM         │   │
│  │ Simulation  │  │   Extractor     │   │
│  │             │  │                 │   │
│  └─────────────┘  └─────────────────┘   │
├─────────────────────────────────────────┤
│         Anti-Detection Layer            │
│  • TLS Fingerprint Spoofing             │
│  • JavaScript Environment Masking       │
│  • Behavioral Pattern Matching          │
└─────────────────────────────────────────┘
```

### 4.2 Data Flow
```
User Request → Session Init → Challenge Solve → 
Page Load → Human Simulation → Data Extract → 
DOM Calculate → Results Return
```

---

## 5. Success Metrics

### 5.1 Primary Goals
- **Property Access**: 100% success rate on target Valencia properties
- **DOM Extraction**: >85% accuracy on days-on-market calculation
- **Session Persistence**: >15 minutes without detection
- **Rate Compliance**: <1 request per 3 seconds sustained

### 5.2 Detection Avoidance
- **Challenge Pages**: <10% encounter rate
- **IP Blocks**: 0% occurrence  
- **Session Kills**: <5% rate over 20-property analysis

---

## 6. Legal & Ethical Considerations

### 6.1 Legitimate Use Case
```
✅ Personal house buying research
✅ Single-user, low-volume queries
✅ Public data aggregation
✅ No commercial resale
✅ Respect for rate limits
```

### 6.2 Compliance Measures
```
✅ Human-equivalent request rates
✅ No server overload patterns
✅ Respect robots.txt guidelines
✅ No data redistribution
✅ Personal use documentation
```

---

## 7. Implementation Timeline

**Total Estimated Time**: 6-8 hours
**Priority**: High (Critical for property research)

```
Day 1 (4 hours):
├── 09:00-11:00: Detection analysis & fingerprinting
├── 11:00-12:00: Stealth browser setup
└── 13:00-15:00: Human simulation implementation

Day 2 (2-4 hours):
├── 09:00-10:00: Data extraction engine
├── 10:00-11:00: Valencia property testing  
└── 11:00-12:00: Documentation & handoff
```

**Next Step**: Begin Phase 1 - Detection Fingerprinting Analysis