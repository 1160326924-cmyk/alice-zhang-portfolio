import { inject } from './vendor/vercel-analytics.mjs';

// Initialize Vercel Web Analytics
inject({
  mode: 'production',
  debug: false
});
