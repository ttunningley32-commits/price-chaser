import axios from 'axios';

/**
 * Search Woolworths for a product by term.
 * Returns { name, price, original, onSale, inStock } or null.
 */
export async function searchWoolworths(term) {
  try {
    const { data } = await axios.post(
      'https://www.woolworths.com.au/apis/ui/Search/products',
      {
        Filters: [],
        IsSpecial: false,
        Location: '/shop/search/products',
        PageNumber: 1,
        PageSize: 5,
        SearchTerm: term,
        SortType: 'TraderRelevance',
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          Referer: 'https://www.woolworths.com.au/',
        },
        timeout: 10000,
      }
    );

    const products = data?.Products ?? [];
    if (products.length === 0) return null;

    const p = products[0];
    const price = p.Price ?? p.WasPrice ?? null;
    if (price == null) return null;

    return {
      name: p.Name,
      price: price,
      original: p.WasPrice ?? price,
      onSale: !!p.IsOnSpecial,
      inStock: true,
    };
  } catch (err) {
    console.error('[woolworths] error:', err.message);
    return null;
  }
}
