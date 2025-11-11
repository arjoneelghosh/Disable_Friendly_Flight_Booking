'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ChatMessage } from '@/types';
import { cn } from '@/lib/utils';
import { getTTS } from '@/lib/tts';

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
}

export default function ChatPanel({ messages, onSendMessage, isLoading }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastMessageIdRef = useRef<string>('');
  const ttsRef = useRef(getTTS());

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-speak agent messages for blind users
  useEffect(() => {
    if (messages.length === 0) return;

    const lastMessage = messages[messages.length - 1];
    
    // Only speak assistant messages and avoid duplicates
    if (lastMessage.role === 'assistant' && lastMessage.id !== lastMessageIdRef.current) {
      lastMessageIdRef.current = lastMessage.id;
      
      console.log('🔊 Auto-speaking agent response:', lastMessage.content.substring(0, 50) + '...');
      ttsRef.current.speak(lastMessage.content);
    }
  }, [messages]);

  // Keyboard shortcuts for TTS control (for blind users)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only process if not typing in input field
      const isTyping = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      
      // Escape - Stop TTS
      if (e.key === 'Escape') {
        e.preventDefault();
        ttsRef.current.stop();
        console.log('⏹️ TTS stopped (Escape key)');
      }
      
      // Plus/Equals - Increase speed
      if ((e.key === '+' || e.key === '=') && !e.shiftKey && !isTyping) {
        e.preventDefault();
        const currentRate = 1.0; // Default rate
        const newRate = Math.min(currentRate + 0.25, 2.0);
        ttsRef.current.setOptions({ rate: newRate });
        console.log(`⚡ TTS speed increased to ${newRate}x`);
      }
      
      // Minus - Decrease speed
      if (e.key === '-' && !isTyping) {
        e.preventDefault();
        const currentRate = 1.0; // Default rate
        const newRate = Math.max(currentRate - 0.25, 0.5);
        ttsRef.current.setOptions({ rate: newRate });
        console.log(`🐌 TTS speed decreased to ${newRate}x`);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  return (
    <Card className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <h2 className="text-xl font-semibold">Chat with AI Agent</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Ask me to find flights for you
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          🔊 TTS: Esc=Stop, +/-=Speed | 🎤 Press 'M' to restart mic
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <p className="text-lg mb-2">Welcome to FlightFinder AI! ✈️</p>
              <p className="text-sm">Try: "Find flights from Delhi to Dubai tomorrow"</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'flex',
                message.role === 'user' ? 'justify-end' : 'justify-start'
              )}
            >
              <div
                className={cn(
                  'max-w-[80%] rounded-lg p-3',
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-foreground'
                )}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                <p className="text-xs opacity-70 mt-1">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-border">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            disabled={isLoading}
            className="flex-1"
            aria-label="Chat input"
          />
          <Button type="submit" disabled={isLoading || !input.trim()}>
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}
