// frontend/src/utils/api.js

const DEFAULT_PROD_API = 'https://vaidycare-ai.onrender.com';
const DEFAULT_DEV_API = 'http://localhost:5000';

const rawEnvUrl = (import.meta.env.VITE_API_URL || '').trim();
// Guard against misconfigured VITE_API_URL pointing to the Vercel frontend itself (which causes 405 on POST)
const validEnvUrl = rawEnvUrl && !rawEnvUrl.includes('vercel.app') ? rawEnvUrl : '';

export const API_BASE = (
  import.meta.env.PROD
    ? (validEnvUrl || DEFAULT_PROD_API)
    : (validEnvUrl || DEFAULT_DEV_API)
).replace(/\/+$/, '');
