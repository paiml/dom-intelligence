/**
 * Mock HTML responses for testing without making real network calls
 */

export const mockResponses = {
  idealista: {
    homepage: `<!DOCTYPE html>
<html lang="es">
<head><title>Idealista - Portal inmobiliario</title></head>
<body>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "datePosted": "2024-07-15T10:00:00",
    "dateModified": "2024-08-01T10:00:00",
    "offers": {
      "@type": "Offer",
      "price": 450000,
      "priceCurrency": "EUR"
    }
  }
  </script>
  <div class="main-content">
    <script>window.__INITIAL_STATE__ = {"adCreated":"2024-07-15T10:00:00","adModified":"2024-08-01T10:00:00","priceDrops":[{"date":"2024-07-20","newPrice":460000},{"date":"2024-08-01","newPrice":450000}]};</script>
    <time datetime="2024-07-15T10:00:00">15 julio 2024</time>
    <span>Referencia: TEST-123</span>
    <span>1250 visitas</span>
  </div>
</body>
</html>`,
    searchPage: `<!DOCTYPE html>
<html lang="es">
<head><title>Venta de pisos en Valencia</title></head>
<body><div class="listing-items">Mock search results</div></body>
</html>`,
    propertyPage: (id: string) => `<!DOCTYPE html>
<html lang="es">
<head><title>Piso en venta - ${id}</title></head>
<body>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "datePosted": "2024-07-15T10:00:00",
    "dateModified": "2024-08-01T10:00:00",
    "name": "Piso en Valencia",
    "offers": {
      "@type": "Offer",
      "price": 450000,
      "priceCurrency": "EUR"
    }
  }
  </script>
  <div class="main-content">
    <script>window.__INITIAL_STATE__ = {"adCreated":"2024-07-15T10:00:00","adModified":"2024-08-01T10:00:00","priceDrops":[{"date":"2024-07-20","newPrice":460000},{"date":"2024-08-01","newPrice":450000}]};</script>
    <time datetime="2024-07-15T10:00:00">15 julio 2024</time>
    <span>Referencia: ${id}</span>
    <span>1250 visitas</span>
  </div>
</body>
</html>`,
  },

  fotocasa: {
    homepage: `<!DOCTYPE html>
<html lang="es">
<head><title>Fotocasa - Tu portal inmobiliario</title></head>
<body>
  <div class="main">Mock Fotocasa Homepage</div>
</body>
</html>`,
    propertyPage: (id: string) => `<!DOCTYPE html>
<html lang="es">
<head>
  <title>Casa en venta - ${id}</title>
  <meta property="article:published_time" content="2024-07-10T09:00:00">
  <meta property="article:modified_time" content="2024-07-25T09:00:00">
</head>
<body>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "datePublished": "2024-07-10T09:00:00",
    "dateModified": "2024-07-25T09:00:00",
    "offers": {
      "@type": "Offer",
      "price": 525000,
      "priceCurrency": "EUR"
    }
  }
  </script>
  <div class="property-details">
    <time datetime="2024-07-10T09:00:00">10 julio 2024</time>
    <span>Referencia: ${id}</span>
    <div class="features-list">
      <li>3 habitaciones</li>
      <li>2 baños</li>
      <li>Garaje</li>
    </div>
  </div>
</body>
</html>`,
  },

  habitaclia: {
    homepage: `<!DOCTYPE html>
<html lang="es">
<head><title>Habitaclia - Casas y pisos</title></head>
<body>
  <div class="main">Mock Habitaclia Homepage</div>
</body>
</html>`,
    propertyPage: (id: string) => `<!DOCTYPE html>
<html lang="es">
<head>
  <title>Vivienda en venta - ${id}</title>
  <meta name="date" content="2024-07-05T08:00:00">
</head>
<body>
  <script>
    window.__INITIAL_STATE__ = {
      "property": {
        "created_at": "2024-07-05T08:00:00",
        "updated_at": "2024-07-18T08:00:00",
        "price": 380000,
        "location": "Barcelona",
        "features": ["Piscina", "Jardín", "Trastero"],
        "price_history": [
          {"date": "2024-07-05", "price": 395000},
          {"date": "2024-07-18", "price": 380000}
        ]
      }
    };
  </script>
  <div class="property-container">
    <time datetime="2024-07-05T08:00:00">5 julio 2024</time>
    <div class="property-features">
      <li>Piscina</li>
      <li>Jardín</li>
      <li>Trastero</li>
    </div>
  </div>
</body>
</html>`,
  },

  lucasfox: {
    homepage: `<!DOCTYPE html>
<html lang="en">
<head><title>Lucas Fox - Luxury Real Estate</title></head>
<body>
  <div class="main">Mock Lucas Fox Homepage</div>
</body>
</html>`,
    propertyPage: (id: string) => `<!DOCTYPE html>
<html lang="en">
<head>
  <title>Luxury Villa - ${id}</title>
  <meta property="article:published_time" content="2024-07-01T10:00:00">
</head>
<body>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "datePublished": "2024-07-01T10:00:00",
    "dateModified": "2024-07-30T10:00:00",
    "name": "Luxury Villa in Costa Blanca",
    "offers": {
      "@type": "Offer", 
      "price": 1250000,
      "priceCurrency": "EUR"
    }
  }
  </script>
  <div class="property-details">
    <time datetime="2024-07-01T10:00:00">July 1, 2024</time>
    <span>Ref: ${id}</span>
    <div class="property-features">
      <li>Sea views</li>
      <li>Swimming pool</li>
      <li>5 bedrooms</li>
      <li>4 bathrooms</li>
    </div>
  </div>
</body>
</html>`,
  },

  error404: `<!DOCTYPE html>
<html>
<head><title>404 Not Found</title></head>
<body><h1>404 - Page Not Found</h1></body>
</html>`,

  error403: `<!DOCTYPE html>
<html>
<head><title>403 Forbidden</title></head>
<body><h1>403 - Access Forbidden</h1></body>
</html>`,
};

/**
 * Mock fetch function for testing
 */
export function createMockFetch() {
  return async (url: string, _options?: RequestInit): Promise<Response> => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 10));

    const urlStr = url.toString().toLowerCase();
    
    // Handle different domains
    if (urlStr.includes('idealista.com')) {
      if (urlStr.includes('/inmueble/')) {
        const id = urlStr.match(/\/inmueble\/(\d+)/)?.[1] || 'TEST';
        return new Response(mockResponses.idealista.propertyPage(id), {
          status: 200,
          headers: new Headers({
            'Content-Type': 'text/html; charset=utf-8',
            'Set-Cookie': 'sessionId=mock123; Path=/; HttpOnly'
          })
        });
      }
      if (urlStr.includes('/venta-viviendas/')) {
        return new Response(mockResponses.idealista.searchPage, {
          status: 200,
          headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' })
        });
      }
      return new Response(mockResponses.idealista.homepage, {
        status: 200,
        headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' })
      });
    }

    if (urlStr.includes('fotocasa')) {
      if (urlStr.includes('/property/') || urlStr.includes('/comprar/vivienda/')) {
        const id = urlStr.match(/\/([^\/]+)$/)?.[1] || 'TEST';
        return new Response(mockResponses.fotocasa.propertyPage(id), {
          status: 200,
          headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' })
        });
      }
      return new Response(mockResponses.fotocasa.homepage, {
        status: 200,
        headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' })
      });
    }

    if (urlStr.includes('habitaclia')) {
      if (urlStr.includes('/property/') || urlStr.includes('/anuncio-')) {
        const id = urlStr.match(/\/([^\/]+)$/)?.[1] || 'TEST';
        return new Response(mockResponses.habitaclia.propertyPage(id), {
          status: 200,
          headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' })
        });
      }
      return new Response(mockResponses.habitaclia.homepage, {
        status: 200,
        headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' })
      });
    }

    if (urlStr.includes('lucasfox.com')) {
      if (urlStr.includes('/property')) {
        const id = urlStr.match(/\/([^\/]+)\.html$/)?.[1] || 'TEST';
        return new Response(mockResponses.lucasfox.propertyPage(id), {
          status: 200,
          headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' })
        });
      }
      return new Response(mockResponses.lucasfox.homepage, {
        status: 200,
        headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' })
      });
    }

    // Default 404 for unknown URLs
    return new Response(mockResponses.error404, {
      status: 404,
      headers: new Headers({ 'Content-Type': 'text/html; charset=utf-8' })
    });
  };
}