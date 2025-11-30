import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export function useStripeUpgrade() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpgrade = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Get the current user's session token
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        throw new Error('You must be logged in to upgrade');
      }

      // 2. Call our backend API to create a checkout session
      const res = await fetch('http://localhost:3001/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to create checkout session');
      }

      const { url } = await res.json();

      // 3. Redirect to Stripe Checkout using the URL
      if (url) {
        window.location.href = url;
      } else {
        throw new Error('No checkout URL received from server');
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Upgrade error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    handleUpgrade,
    isLoading,
    error,
  };
}
