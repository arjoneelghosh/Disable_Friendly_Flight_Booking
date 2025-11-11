'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Plane, LogOut, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ChatPanel from '@/components/ChatPanel';
import ASLInput from '@/components/ASLInput';
import VoiceInput from '@/components/VoiceInput';
import FlightCard from '@/components/FlightCard';
import TripHistory from '@/components/TripHistory';
import { User, ChatMessage, FlightOffer, ROLE_LAYOUTS } from '@/types';
import { chatAPI, flightAPI, tripAPI } from '@/lib/api';

// Helper function to extract passenger name from conversation
function extractName(messages: ChatMessage[]): string {
  const namePattern = /(my name is|i am|i'm|name:)\s+([a-zA-Z\s]+)/i;
  for (let i = messages.length - 1; i >= 0; i--) {
    const match = messages[i].content.match(namePattern);
    if (match && match[2]) {
      return match[2].trim();
    }
  }
  return 'Guest';
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [flights, setFlights] = useState<FlightOffer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showMiddlePane, setShowMiddlePane] = useState(false);
  const [tripRefreshTrigger, setTripRefreshTrigger] = useState(0);
  const voiceInputRef = useRef<any>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (!token || !userStr) {
      router.push('/auth/login');
      return;
    }

    try {
      const parsedUser = JSON.parse(userStr);
      setUser(parsedUser);
      
      // Auto-show middle pane for accessibility users
      if (parsedUser.role === 'deaf_mute' || parsedUser.role === 'blind') {
        setShowMiddlePane(true);
      }
    } catch {
      router.push('/auth/login');
    }
  }, [router]);

  // 'M' key to restart voice input for blind users
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Only for blind users, not when typing in input field
      if (!user || user.role !== 'blind') return;
      const isTyping = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (isTyping) return;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        console.log('🎤 M key pressed - restarting voice input');
        if (voiceInputRef.current) {
          voiceInputRef.current.startListening();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/auth/login');
  };

  const handleSendMessage = async (message: string) => {
    if (!user) return;

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Prepare conversation history for context
      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));
      
      // Send to chat API with history
      const response = await chatAPI.sendMessage(message, user.role, conversationHistory);

      // Add AI response
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);

      // Handle different intents
      if (response.intent === 'search' && response.extracted_data) {
        const { origin, destination, date } = response.extracted_data;
        
        const flightResults = await flightAPI.search(origin, destination, date);
        setFlights(flightResults.flights);
        setShowMiddlePane(true);

        // For blind users - speak flight results after agent message
        if (user.role === 'blind' && flightResults.flights.length > 0) {
          // Import TTS at the top and use it here
          const { getTTS, speakFlightResult } = await import('@/lib/tts');
          const tts = getTTS();
          
          // Wait for agent message to finish speaking, then speak flights
          setTimeout(() => {
            tts.enqueue(`I found ${flightResults.flights.length} flights. Here are your options:`);
            
            flightResults.flights.forEach((flight: FlightOffer, index: number) => {
              tts.enqueue(`Option ${index + 1}:`);
              speakFlightResult({
                airline: flight.airline,
                price: flight.price,
                departure_time: flight.departure_time,
                arrival_time: flight.arrival_time,
                duration: flight.duration
              });
            });
            
            tts.enqueue('To book a flight, say: Book option 1, or Book the cheapest flight.');
          }, 3000); // Wait 3 seconds for agent message to finish
        }

        // Save search to trip history
        await tripAPI.createTrip({
          origin,
          destination,
          depart_date: date,
          query: message,
          details: { 
            status: 'searched',
            flights: flightResults.flights 
          },
        });
        setTripRefreshTrigger(prev => prev + 1); // Trigger refresh
      } else if (response.intent === 'book') {
        // User wants to book - extract flight details from conversation
        console.log('Booking intent detected');
        
        if (flights.length > 0) {
          // Find which flight they want (parse message for airline name or price)
          const selectedFlight = flights.find(f => 
            message.toLowerCase().includes(f.airline.toLowerCase()) ||
            message.toLowerCase().includes(f.price.toString())
          ) || flights[0]; // Default to first flight
          
          // Save as booked trip
          await tripAPI.createTrip({
            origin: selectedFlight.id.split('-')[0] || 'Unknown',
            destination: selectedFlight.id.split('-')[1] || 'Unknown',
            depart_date: selectedFlight.departure_time.split('T')[0],
            query: `Booked: ${message}`,
            details: {
              status: 'booked',
              flight: selectedFlight,
              passenger_name: extractName(messages),
              booking_time: new Date().toISOString()
            },
          });
          setTripRefreshTrigger(prev => prev + 1); // Trigger refresh
          
          console.log('Trip saved with booking status');
        }
      } else if (response.intent === 'view_trips') {
        // Show trip history panel
        setShowMiddlePane(false);
        console.log('Showing trip history');
      } else if (response.intent === 'new_search') {
        // Clear current search
        setFlights([]);
        setShowMiddlePane(false);
        console.log('Starting new search');
      }
    } catch (error) {
      console.error('Error:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const layout = ROLE_LAYOUTS[user.role];

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Plane className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold gradient-text">FlightFinder AI</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium">{user.email}</p>
              <p className="text-xs text-muted-foreground capitalize">
                {user.role.replace('_', '/')} Mode
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto p-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={showMiddlePane ? '3-pane' : '2-pane'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid gap-4"
            style={{
              gridTemplateColumns: showMiddlePane
                ? `${layout.chatWidth}% ${layout.middleWidth}% ${layout.resultsWidth}%`
                : '50% 50%',
              height: 'calc(100vh - 120px)',
            }}
          >
            {/* Left: Chat */}
            <motion.div layout className="overflow-hidden">
              <ChatPanel
                messages={messages}
                onSendMessage={handleSendMessage}
                isLoading={isLoading}
              />
            </motion.div>

            {/* Middle: ASL Camera or Voice Input */}
            {showMiddlePane && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="overflow-hidden"
              >
                {user.role === 'deaf_mute' ? (
                  <ASLInput onText={handleSendMessage} autoStart={true} />
                ) : (
                  <VoiceInput 
                    ref={voiceInputRef}
                    onTranscript={handleSendMessage} 
                    autoStart={user.role === 'blind'} 
                  />
                )}
              </motion.div>
            )}

            {/* Right: Flight Results or Trip History */}
            <motion.div layout className="overflow-hidden">
              {showMiddlePane && flights.length > 0 ? (
                <div className="h-full flex flex-col gap-4 overflow-y-auto p-4 bg-card rounded-lg">
                  <h2 className="text-xl font-semibold sticky top-0 bg-card pb-2">
                    Flight Results ({flights.length})
                  </h2>
                  {flights.map((flight) => (
                    <FlightCard key={flight.id} flight={flight} />
                  ))}
                </div>
              ) : (
                <TripHistory refreshTrigger={tripRefreshTrigger} />
              )}
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {!showMiddlePane && (
          <div className="fixed bottom-8 right-8">
            <Button
              size="lg"
              onClick={() => setShowMiddlePane(true)}
              className="shadow-lg"
            >
              Start New Search
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
