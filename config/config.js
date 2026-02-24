// backend-us/config/config.js - SaveTide US Configuration

module.exports = {
  // Server port
  PORT: process.env.PORT || 3000,

  // Environment
  NODE_ENV: process.env.NODE_ENV || 'development',

  // CORS - Allow Chrome extension requests
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',

  // Cache - TTL in seconds
  CACHE_TTL: 3600, // 1 hour

  // Rate limiting
  MAX_REQUESTS_PER_MINUTE: 60,

  // Scraping timeout (ms)
  SCRAPING_TIMEOUT: 10000,

  // User agents for rotation
  USER_AGENTS: [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  ],

  // Supported US retailers with their search URLs
  SUPPORTED_SITES: {
    amazon: {
      domain: 'amazon.com',
      searchUrl: 'https://www.amazon.com/s?k=',
      enabled: true
    },
    walmart: {
      domain: 'walmart.com',
      searchUrl: 'https://www.walmart.com/search?q=',
      enabled: true
    },
    target: {
      domain: 'target.com',
      searchUrl: 'https://www.target.com/s?searchTerm=',
      enabled: true
    },
    bestbuy: {
      domain: 'bestbuy.com',
      searchUrl: 'https://www.bestbuy.com/site/searchpage.jsp?st=',
      enabled: true
    },
    newegg: {
      domain: 'newegg.com',
      searchUrl: 'https://www.newegg.com/p/pl?d=',
      enabled: true
    },
    bhphotovideo: {
      domain: 'bhphotovideo.com',
      searchUrl: 'https://www.bhphotovideo.com/c/search?q=',
      enabled: true
    },
    ebay: {
      domain: 'ebay.com',
      searchUrl: 'https://www.ebay.com/sch/i.html?_nkw=',
      enabled: true
    },
    rakuten: {
      domain: 'rakuten.com',
      searchUrl: 'https://www.rakuten.com/search?query=',
      enabled: true
    },
    costco: {
      domain: 'costco.com',
      searchUrl: 'https://www.costco.com/CatalogSearch?keyword=',
      enabled: true
    },
    samsclub: {
      domain: 'samsclub.com',
      searchUrl: 'https://www.samsclub.com/s?searchTerm=',
      enabled: true
    }
  }
};
