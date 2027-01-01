import axios from 'axios';

export const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const errorText = (e: unknown): string =>
  (axios.isAxiosError(e) && e.response?.data?.message) || 'Cannot reach the server. Is the backend running?';
