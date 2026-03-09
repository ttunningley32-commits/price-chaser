import axios from 'axios';

/**
 * Search Coles for a product by term.
 * Returns { name, price, original, onSale, inStock } or null.
 */
export async function searchColes(term) {
  try {
    const { data } = await axios.get(
      'https://www.coles.com.au/api/2.0.0/product/search/',
      {
        params: { term, pageSize: 5 },
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          Accept: 'application/json',
          Referer: 'https://www.coles.com.au/',
        },
        timeout: 10000,
      }
    );

    const results = data?.results ?? data?.catalogEntryView ?? [];
    if (results.length === 0) return null;

    const p = results[0];
    const pricing = p.pricing ?? {};
    const price = pricing.now ?? p.price ?? null;
    if (price == null) return null;

    return {
      name: p.name ?? p.catalogEntryTypeCode,
      price: parseFloat(price),
      original: parseFloat(pricing.was ?? price),
      onSale: !!pricing.onSale,
      inStock: true,
    };
  } catch (err) {
    console.error('[coles] error:', err.message);
    return null;
  }
}
