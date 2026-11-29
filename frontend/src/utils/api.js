// frontend/src/utils/api.js

const DEFAULT_PROD_API = 'https://vaidycare-ai.onrender.com';
const DEFAULT_DEV_API = 'http://localhost:5000';

export const API_BASE = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? DEFAULT_PROD_API : DEFAULT_DEV_API)
).replace(/\/+$/, '');
