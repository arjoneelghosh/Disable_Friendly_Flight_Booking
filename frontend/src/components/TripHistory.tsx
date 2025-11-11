'use client';

import React, { useEffect, useState } from 'react';
import { History, Trash2, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trip } from '@/types';
import { tripAPI } from '@/lib/api';
import { formatDate } from '@/lib/utils';

interface TripHistoryProps {
  refreshTrigger?: number; // Increment this to force refresh
}

export default function TripHistory({ refreshTrigger }: TripHistoryProps = {}) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTrips();
  }, [refreshTrigger]); // Refresh when trigger changes

  const loadTrips = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await tripAPI.getTrips();
      setTrips(data);
    } catch (err) {
      setError('Failed to load trips');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (tripId: number) => {
    try {
      await tripAPI.deleteTrip(tripId);
      setTrips(trips.filter(t => t.id !== tripId));
    } catch (err) {
      console.error('Failed to delete trip:', err);
    }
  };

  return (
    <Card className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-semibold">Trip History</h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="text-center text-destructive p-4">
            {error}
          </div>
        ) : trips.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <History className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No trips yet</p>
              <p className="text-sm mt-1">Start by searching for flights</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {trips.map((trip) => (
              <div
                key={trip.id}
                className="p-4 bg-secondary rounded-lg hover:bg-secondary/80 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-semibold">{trip.origin}</span>
                      <span className="text-muted-foreground">→</span>
                      <span className="font-semibold">{trip.destination}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(trip.depart_date)}
                    </p>
                    {trip.query && (
                      <p className="text-xs text-muted-foreground mt-1 italic">
                        "{trip.query}"
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(trip.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                
                {trip.details && trip.details.flights && (
                  <div className="mt-2 pt-2 border-t border-border">
                    <p className="text-xs text-muted-foreground">
                      {trip.details.flights.length} flight{trip.details.flights.length !== 1 ? 's' : ''} found
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-4 border-t border-border">
        <Button
          variant="outline"
          className="w-full"
          onClick={loadTrips}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Refreshing...
            </>
          ) : (
            'Refresh'
          )}
        </Button>
      </div>
    </Card>
  );
}
