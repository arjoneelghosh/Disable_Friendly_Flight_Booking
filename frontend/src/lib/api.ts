import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    console.warn('No token found in localStorage for API request');
  }
  return config;
});

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error('Unauthorized error:', error.response?.data);
      console.error('Token in storage:', localStorage.getItem('token') ? 'exists' : 'missing');
      // Temporarily disabled auto-redirect for debugging
      // localStorage.removeItem('token');
      // localStorage.removeItem('user');
      // window.location.href = '/auth/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  signup: async (email: string, password: string, role: string) => {
    const response = await api.post('/auth/signup', { email, password, role });
    return response.data;
  },
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// Chat API
export const chatAPI = {
  sendMessage: async (message: string, role: string, conversation_history?: Array<{role: string, content: string}>) => {
    const response = await api.post('/chat', { 
      message, 
      role,
      conversation_history: conversation_history || []
    });
    return response.data;
  },
};

// Flight API
export const flightAPI = {
  search: async (origin: string, destination: string, depart_date: string, adults: number = 1) => {
    const response = await api.post('/flights/search', {
      origin,
      destination,
      depart_date,
      adults,
    });
    return response.data;
  },
  getMock: async () => {
    const response = await api.get('/flights/mock');
    return response.data;
  },
};

// Trip API
export const tripAPI = {
  getTrips: async (limit: number = 50) => {
    const response = await api.get(`/trips?limit=${limit}`);
    return response.data;
  },
  createTrip: async (tripData: {
    origin: string;
    destination: string;
    depart_date: string;
    details?: any;
    query?: string;
  }) => {
    const response = await api.post('/trips', tripData);
    return response.data;
  },
  deleteTrip: async (tripId: number) => {
    await api.delete(`/trips/${tripId}`);
  },
};

// ASL API
export const aslAPI = {
  getCameraStatus: async () => {
    const response = await api.get('/asl/camera');
    return response.data;
  },
  recognizeGesture: async (imageData: string) => {
    const response = await api.post('/asl/recognize', { image: imageData });
    return response.data;
  },
};

export default api;
