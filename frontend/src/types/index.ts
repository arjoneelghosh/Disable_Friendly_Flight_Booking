export interface User {
  id: number;
  email: string;
  role: 'deaf_mute' | 'blind' | 'normal';
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ChatResponse {
  response: string;
  intent?: string;
  extracted_data?: {
    origin: string;
    destination: string;
    date: string;
  };
}

export interface FlightOffer {
  id: string;
  airline: string;
  price: number;
  currency: string;
  departure_time: string;
  arrival_time: string;
  duration: string;
  stops: number;
}

export interface FlightSearchResponse {
  flights: FlightOffer[];
  count: number;
}

export interface Trip {
  id: number;
  user_id: number;
  origin: string;
  destination: string;
  depart_date: string;
  details?: any;
  query?: string;
  created_at: string;
}

export type UserRole = 'deaf_mute' | 'blind' | 'normal';

export interface LayoutConfig {
  chatWidth: number;
  middleWidth: number;
  resultsWidth: number;
}

export const ROLE_LAYOUTS: Record<UserRole, LayoutConfig> = {
  deaf_mute: { chatWidth: 20, middleWidth: 40, resultsWidth: 40 },
  blind: { chatWidth: 40, middleWidth: 20, resultsWidth: 40 },
  normal: { chatWidth: 40, middleWidth: 20, resultsWidth: 40 },
};
