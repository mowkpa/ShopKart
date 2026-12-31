import { demo, guestApi } from './guest';
import axios from 'axios';

// Create Axios instance configured for ShopKart API
// withCredentials: true ensures HttpOnly JWT cookies are sent with cross-origin requests
const api = axios.create({
  baseURL: 'http://localhost:5000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default demo ? guestApi : api;
