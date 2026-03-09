import axios from 'axios';
import * as cheerio from 'cheerio';

/**
 * Search ALDI specials page for a product matching the given term.
 * Returns { name, price, original, onSale, inStock } or null.
 * ALDI has no search API so we scrape the weekly specials HTML.
 */
export async function searchAldi(term) {
  try {
    const { data: html } = await axios.get(
      'https://www.aldi.com.au/en/groceries/',
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          Accept: 'text/html',
        },
        timeout: 15000,
      }
    );

    const $ = cheerio.load(html);
    const keywords = term.toLowerCase().split(' ');

    let best = null;

    // ALDI product cards — selector may need updating if ALDI changes their markup
    $('[class*="product"], [class*="tile"], [class*="item"]').each((_, el) => {
      const nameEl = $(el).find('[class*="title"], [class*="name"], h3, h4').first();
      const name = nameEl.text().trim();
      if (!name) return;

      const nameLower = name.toLowerCase();
      const matches = keywords.every(kw => nameLower.includes(kw));
      if (!matches) return;

      const priceText = $(el)
        .find('[class*="price"]')
        .first()
        .text()
        .replace(/[^0-9.]/g, '');
      const price = parseFloat(priceText);
      if (isNaN(price)) return;

      if (!best) {
        best = { name, price, original: price, onSale: false, inStock: true };
      }
    });

    return best;
  } catch (err) {
    console.error('[aldi] error:', err.message);
    return null;
  }
}
