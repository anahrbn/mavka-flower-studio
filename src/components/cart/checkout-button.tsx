'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';

export function CheckoutButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" size="lg" className="mt-4 w-full sm:w-auto">
      {pending ? 'Redirecting to payment…' : 'Checkout'}
    </Button>
  );
}
