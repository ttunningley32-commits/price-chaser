import cron from 'node-cron';
import axios from 'axios';
import { createClient } from '@supabase/supabase-js';
import { searchWoolworths } from '../scrapers/woolworths.js';
import { searchColes } from '../scrapers/coles.js';
import { searchAldi } from '../scrapers/aldi.js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100;

const scrapers = {
  woolworths: searchWoolworths,
  coles: searchColes,
  aldi: searchAldi,
};

async function sendExpoPushBatch(messages) {
  for (let i = 0; i < messages.length; i += BATCH_SIZE) {
    const batch = messages.slice(i, i + BATCH_SIZE);
    try {
      await axios.post(EXPO_PUSH_URL, batch, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 15000,
      });
      console.log(`[priceChecker] sent ${batch.length} push notification(s)`);
    } catch (err) {
      console.error('[priceChecker] push error:', err.message);
    }
  }
}

async function runPriceCheck() {
  console.log('[priceChecker] starting price check…');

  // 1. Fetch all active tracked products
  const { data: products, error: prodError } = await supabase
    .from('tracked_products')
    .select('*')
    .eq('alert_enabled', true);

  if (prodError) {
    console.error('[priceChecker] failed to fetch products:', prodError.message);
    return;
  }

  if (!products || products.length === 0) {
    console.log('[priceChecker] no tracked products found');
    return;
  }

  // 2. Fetch all push tokens keyed by user_id
  const { data: tokenRows, error: tokenError } = await supabase
    .from('push_tokens')
    .select('user_id, expo_token');

  if (tokenError) {
    console.error('[priceChecker] failed to fetch tokens:', tokenError.message);
    return;
  }

  const tokenMap = Object.fromEntries(
    (tokenRows ?? []).map(r => [r.user_id, r.expo_token])
  );

  const pushMessages = [];

  // 3. Check each product
  await Promise.all(
    products.map(async product => {
      const stores = product.stores ?? ['woolworths', 'coles', 'aldi'];
      const token = tokenMap[product.user_id];
      if (!token) return;

      await Promise.all(
        stores.map(async store => {
          const scraper = scrapers[store];
          if (!scraper) return;

          const result = await scraper(product.search_term);
          if (!result) return;

          if (result.price <= product.alert_price) {
            pushMessages.push({
              to: token,
              title: '💰 Price Drop!',
              body: `${product.name} is now $${result.price.toFixed(2)} at ${
                store.charAt(0).toUpperCase() + store.slice(1)
              } (your alert: $${product.alert_price.toFixed(2)})`,
              data: {
                productId: product.id,
                store,
                price: result.price,
              },
              sound: 'default',
            });
          }
        })
      );
    })
  );

  // 4. Send all push notifications in batches
  if (pushMessages.length > 0) {
    await sendExpoPushBatch(pushMessages);
  } else {
    console.log('[priceChecker] no price drops found');
  }

  console.log('[priceChecker] done');
}

// Run at the top of every hour
cron.schedule('0 * * * *', runPriceCheck);

console.log('[priceChecker] scheduled — runs every hour at :00');

export { runPriceCheck };
