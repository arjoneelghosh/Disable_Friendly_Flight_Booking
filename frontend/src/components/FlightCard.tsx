'use client';

import React from 'react';
import { Plane } from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FlightOffer } from '@/types';
import { formatCurrency, formatTime } from '@/lib/utils';

interface FlightCardProps {
  flight: FlightOffer;
  onSelect?: (flight: FlightOffer) => void;
}

export default function FlightCard({ flight, onSelect }: FlightCardProps) {
  return (
    <Card className="hover:border-primary transition-colors">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Plane className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">{flight.airline}</h3>
              <p className="text-sm text-muted-foreground">
                {flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-primary">
              {formatCurrency(flight.price, flight.currency)}
            </p>
            <p className="text-xs text-muted-foreground">per person</p>
          </div>
        </div>

        <div className="flex items-center justify-between py-4 border-t border-border">
          <div>
            <p className="text-sm text-muted-foreground">Departure</p>
            <p className="text-xl font-semibold">{formatTime(flight.departure_time)}</p>
          </div>
          
          <div className="flex-1 px-4">
            <div className="border-t-2 border-dashed border-border relative">
              <Plane className="w-4 h-4 text-muted-foreground absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-card rotate-90" />
            </div>
            <p className="text-xs text-muted-foreground text-center mt-1">
              {flight.duration}
            </p>
          </div>

          <div className="text-right">
            <p className="text-sm text-muted-foreground">Arrival</p>
            <p className="text-xl font-semibold">{formatTime(flight.arrival_time)}</p>
          </div>
        </div>
      </CardContent>
      
      {onSelect && (
        <CardFooter>
          <Button 
            className="w-full" 
            onClick={() => onSelect(flight)}
          >
            Select Flight
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
