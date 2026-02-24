// backend-us/src/scraper.js - SaveTide US Scraper

const axios = require('axios');

class PriceScraper {
  constructor() {
    this.serpApiKey = process.env.SERPAPI_KEY || '';
    this.serpApiUrl = 'https://serpapi.com/search';

    // US affiliate IDs (set in environment variables)
    this.affiliateIds = {
      amazon: process.env.AMAZON_TAG || '',
      walmart: process.env.WALMART_AFFILIATE_ID || '',
      target: process.env.TARGET_AFFILIATE_ID || '',
      bestbuy: process.env.BESTBUY_AFFILIATE_ID || '',
      newegg: process.env.NEWEGG_AFFILIATE_ID || '',
      ebay: process.env.EBAY_AFFILIATE_ID || ''
    };
  }

  cleanSearchQuery(query) {
    return query.trim().replace(/[^\w\s]/gi, ' ').replace(/\s+/g, ' ').trim();
  }

  mapMerchantName(merchant) {
    const mapping = {
      'Amazon': 'Amazon',
      'Amazon.com': 'Amazon',
      'Walmart': 'Walmart',
      'Walmart.com': 'Walmart',
      'Target': 'Target',
      'Target.com': 'Target',
      'Best Buy': 'Best Buy',
      'BestBuy': 'Best Buy',
      'BestBuy.com': 'Best Buy',
      'Newegg': 'Newegg',
      'Newegg.com': 'Newegg',
      'B&H': 'B&H Photo',
      'B&H Photo': 'B&H Photo',
      'B&H Photo Video': 'B&H Photo',
      'bhphotovideo': 'B&H Photo',
      'eBay': 'eBay',
      'Rakuten': 'Rakuten',
      'Rakuten.com': 'Rakuten',
      'Costco': 'Costco',
      'Costco.com': 'Costco',
      "Sam's Club": "Sam's Club",
      'SamsClub': "Sam's Club"
    };

    for (const [key, value] of Object.entries(mapping)) {
      if (merchant.toLowerCase().includes(key.toLowerCase())) {
        return value;
      }
    }
    return merchant;
  }

  isValidUrl(string) {
    try {
      const url = new URL(string);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
      return false;
    }
  }

  // Build direct search URL on the retailer site
  buildDirectSearchUrl(siteName, productTitle) {
    const encodedTitle = encodeURIComponent(productTitle);

    const searchUrls = {
      'Amazon': `https://www.amazon.com/s?k=${encodedTitle}`,
      'Walmart': `https://www.walmart.com/search?q=${encodedTitle}`,
      'Target': `https://www.target.com/s?searchTerm=${encodedTitle}`,
      'Best Buy': `https://www.bestbuy.com/site/searchpage.jsp?st=${encodedTitle}`,
      'Newegg': `https://www.newegg.com/p/pl?d=${encodedTitle}`,
      'B&H Photo': `https://www.bhphotovideo.com/c/search?q=${encodedTitle}`,
      'eBay': `https://www.ebay.com/sch/i.html?_nkw=${encodedTitle}`,
      'Rakuten': `https://www.rakuten.com/search?query=${encodedTitle}`,
      'Costco': `https://www.costco.com/CatalogSearch?keyword=${encodedTitle}`,
      "Sam's Club": `https://www.samsclub.com/s?searchTerm=${encodedTitle}`
    };

    return searchUrls[siteName] || null;
  }

  // Extract merchant URL from SerpAPI response fields
  extractMerchantUrl(item) {
    // Priority: product_link > link > build search URL

    // 1. Try product_link (direct merchant URL)
    if (item.product_link && this.isValidUrl(item.product_link)) {
      const url = item.product_link;
      if (!url.includes('google.com') && !url.includes('googleadservices')) {
        console.log(`  ✓ Direct merchant URL found`);
        return url;
      }
    }

    // 2. Try link
    if (item.link && this.isValidUrl(item.link)) {
      const url = item.link;
      if (!url.includes('google.com') && !url.includes('googleadservices')) {
        console.log(`  ✓ Direct link found`);
        return url;
      }
    }

    // 3. Build search URL from site name and product title
    if (item.source && item.title) {
      const siteName = this.mapMerchantName(item.source);
      const searchUrl = this.buildDirectSearchUrl(siteName, item.title);
      if (searchUrl) {
        console.log(`  → Built search URL for ${siteName}`);
        return searchUrl;
      }
    }

    console.log(`  ✗ No valid URL found`);
    return null;
  }

  addAffiliateTag(url, siteName) {
    if (!url || !this.isValidUrl(url)) return url;

    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.toLowerCase();

      // Amazon US affiliate tag
      if (hostname.includes('amazon') && this.affiliateIds.amazon) {
        urlObj.searchParams.set('tag', this.affiliateIds.amazon);
        console.log(`  💰 Added Amazon tag: ${this.affiliateIds.amazon}`);
        return urlObj.toString();
      }

      // eBay affiliate (EPN)
      if (hostname.includes('ebay') && this.affiliateIds.ebay) {
        urlObj.searchParams.set('mkevt', '1');
        urlObj.searchParams.set('mkcid', '1');
        urlObj.searchParams.set('mkrid', this.affiliateIds.ebay);
        return urlObj.toString();
      }

      // Other retailers - return normal URL for now
      return url;

    } catch (error) {
      return url;
    }
  }

  extractPrice(priceData) {
    if (!priceData) return null;
    if (typeof priceData === 'number') return priceData;

    if (typeof priceData === 'string') {
      // Remove currency symbols and commas, keep digits and decimal point
      const cleanPrice = priceData.replace(/[^\d.]/g, '');
      const price = parseFloat(cleanPrice);

      if (!isNaN(price) && price > 0 && price < 100000) {
        return price;
      }
    }
    return null;
  }

  async scrapeGoogleShopping(query) {
    if (!this.serpApiKey) {
      console.error('❌ SERPAPI_KEY not configured');
      return [];
    }

    try {
      console.log(`🔍 [SerpAPI] Searching Google Shopping US: ${query}`);

      const response = await axios.get(this.serpApiUrl, {
        params: {
          api_key: this.serpApiKey,
          engine: 'google_shopping',
          q: query,
          gl: 'us',
          hl: 'en',
          location: 'United States',
          google_domain: 'google.com',
          num: 50
        },
        timeout: 30000
      });

      const data = response.data;

      if (!data.shopping_results || data.shopping_results.length === 0) {
        console.log('⚠️  No shopping results found');
        return [];
      }

      console.log(`✅ SerpAPI returned ${data.shopping_results.length} results`);
      console.log(`📝 Processing results...`);

      const results = [];
      const seenMerchants = new Set();

      for (const item of data.shopping_results) {
        const price = this.extractPrice(item.price || item.extracted_price);

        if (!price) {
          console.log(`  ⏭️  Skipping result without price`);
          continue;
        }

        console.log(`\n  🔍 Processing: ${item.source || 'Unknown'} - $${price}`);

        // Extract merchant URL
        let merchantUrl = this.extractMerchantUrl(item);

        if (!merchantUrl) {
          console.log(`  ✗ Skipping: no valid URL`);
          continue;
        }

        const merchantName = this.mapMerchantName(item.source || 'Unknown retailer');

        // Add affiliate tag
        merchantUrl = this.addAffiliateTag(merchantUrl, merchantName);

        const merchantKey = merchantName.toLowerCase();

        // Deduplicate: keep lowest price per merchant
        if (seenMerchants.has(merchantKey)) {
          const existingIndex = results.findIndex(r => r.site.toLowerCase() === merchantKey);
          if (existingIndex !== -1 && results[existingIndex].price > price) {
            console.log(`  ↻ Updating ${merchantName} with better price`);
            results[existingIndex] = {
              title: item.title || query,
              price: price,
              url: merchantUrl,
              image: item.thumbnail || '',
              site: merchantName,
              availability: 'In Stock',
              rating: item.rating || null
            };
          } else {
            console.log(`  ⏭️  Already have ${merchantName}`);
          }
          continue;
        }

        seenMerchants.add(merchantKey);
        console.log(`  ✓ Added ${merchantName}`);

        results.push({
          title: item.title || query,
          price: price,
          url: merchantUrl,
          image: item.thumbnail || '',
          site: merchantName,
          availability: 'In Stock',
          rating: item.rating || null
        });
      }

      results.sort((a, b) => a.price - b.price);

      console.log(`\n✅ Final: ${results.length} unique US retailers with valid URLs`);
      const sites = results.map(r => r.site).join(', ');
      console.log(`📊 Retailers: ${sites}`);

      return results;

    } catch (error) {
      console.error(`❌ SerpAPI error: ${error.message}`);
      if (error.response) {
        console.error(`   Status: ${error.response.status}`);
      }
      return [];
    }
  }

  async scrapeAll(query) {
    const cleanQuery = this.cleanSearchQuery(query);

    console.log(`\n${'='.repeat(60)}`);
    console.log(`🔍 Scraping US prices for: "${cleanQuery}"`);
    console.log(`📊 SerpAPI: ${this.serpApiKey ? 'ENABLED ✅' : 'DISABLED ❌'}`);
    console.log('='.repeat(60));

    const results = await this.scrapeGoogleShopping(cleanQuery);

    console.log(`\n✅ Total: ${results.length} results`);
    console.log('='.repeat(60) + '\n');

    return {
      query: cleanQuery,
      totalResults: results.length,
      results: results,
      timestamp: new Date().toISOString(),
      source: 'Google Shopping US via SerpAPI'
    };
  }
}

module.exports = PriceScraper;
