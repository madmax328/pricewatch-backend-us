// backend-us/server.js - SaveTide US Backend

const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const SERPAPI_KEY = process.env.SERPAPI_KEY;

app.get('/', (req, res) => {
  res.json({ name: 'SaveTide US Backend', version: '1.0.0', region: 'US' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0', region: 'US' });
});

// Trusted US retailers
const TRUSTED_MERCHANTS = [
  'amazon', 'walmart', 'target', 'best buy', 'bestbuy',
  'newegg', 'b&h', 'bhphotovideo', 'b&h photo video',
  'ebay', 'rakuten', 'costco', "sam's club", 'samsclub'
];

function isTrustedMerchant(source) {
  if (!source) return false;
  const sourceLower = source.toLowerCase();
  return TRUSTED_MERCHANTS.some(merchant => sourceLower.includes(merchant));
}

function extractDomain(source) {
  if (!source) return null;
  const sourceLower = source.toLowerCase();
  if (sourceLower.includes('amazon')) return 'amazon.com';
  if (sourceLower.includes('walmart')) return 'walmart.com';
  if (sourceLower.includes('target')) return 'target.com';
  if (sourceLower.includes('best buy') || sourceLower.includes('bestbuy')) return 'bestbuy.com';
  if (sourceLower.includes('newegg')) return 'newegg.com';
  if (sourceLower.includes('b&h') || sourceLower.includes('bhphoto')) return 'bhphotovideo.com';
  if (sourceLower.includes('ebay')) return 'ebay.com';
  if (sourceLower.includes('rakuten')) return 'rakuten.com';
  if (sourceLower.includes('costco')) return 'costco.com';
  if (sourceLower.includes("sam's club") || sourceLower.includes('samsclub')) return 'samsclub.com';
  return null;
}

app.post('/api/compare', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query required' });
    }

    console.log(`\n[API] Searching: "${query}"`);

    // Google Shopping - US
    const response = await axios.get('https://serpapi.com/search.json', {
      params: {
        engine: 'google_shopping',
        q: query,
        location: 'United States',
        hl: 'en',
        gl: 'us',
        google_domain: 'google.com',
        api_key: SERPAPI_KEY,
        num: 40
      },
      timeout: 15000
    });

    const shoppingResults = response.data.shopping_results || [];
    console.log(`[Shopping] ${shoppingResults.length} raw results`);

    if (shoppingResults.length === 0) {
      return res.json({ results: [], total: 0 });
    }

    // Filter and format
    const filteredResults = shoppingResults
      .map(item => {
        if (!isTrustedMerchant(item.source)) return null;

        let price = item.extracted_price;
        if (!price && item.price) {
          const priceStr = item.price.replace(/[^\d.]/g, '');
          price = parseFloat(priceStr);
        }

        if (!price || isNaN(price) || price <= 0) return null;

        const domain = extractDomain(item.source);

        return {
          title: item.title || 'Product',
          price: price,
          priceFormatted: `$${price.toFixed(2)}`,
          source: item.source,
          link: item.product_link || item.link || '#',
          image: item.thumbnail || '',
          rating: item.rating || null,
          reviews: item.reviews || null,
          domain: domain
        };
      })
      .filter(item => item !== null);

    // Deduplicate by merchant (keep lowest price)
    const byMerchant = new Map();
    for (const item of filteredResults) {
      const key = item.domain || item.source;
      if (!byMerchant.has(key) || byMerchant.get(key).price > item.price) {
        byMerchant.set(key, item);
      }
    }

    // Sort by price and limit to 10
    const finalResults = Array.from(byMerchant.values())
      .sort((a, b) => a.price - b.price)
      .slice(0, 10);

    console.log(`[API] ${finalResults.length} trusted US retailers:`);
    finalResults.forEach((r, i) => {
      console.log(`  ${i + 1}. ${r.source} - $${r.price}`);
    });

    res.json({
      results: finalResults,
      total: finalResults.length
    });

  } catch (error) {
    console.error('[API] Error:', error.message);
    res.status(500).json({ error: 'Failed', details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ SaveTide US Backend on port ${PORT}`);
  console.log(`🛍️ Google Shopping + Trusted US retailers`);
});

module.exports = app;
