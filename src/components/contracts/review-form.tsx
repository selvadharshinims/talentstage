'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export function ReviewForm({ contractId, revieweeId }: { contractId: string; revieweeId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (rating < 1) {
      toast.error('Pick a star rating');
      return;
    }
    setSubmitting(true);
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contract_id: contractId,
        reviewee_id: revieweeId,
        rating,
        comment: comment.trim() || undefined,
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      toast.error('Submit failed');
      return;
    }
    toast.success('Review submitted');
    router.push(`/dashboard/contracts/${contractId}`);
    router.refresh();
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="space-y-2">
          <Label>Rating</Label>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onMouseEnter={() => setHover(n)}
                onMouseLeave={() => setHover(0)}
                onClick={() => setRating(n)}
              >
                <Star
                  className={cn(
                    'h-8 w-8 cursor-pointer',
                    n <= (hover || rating) ? 'fill-amber-500 text-amber-500' : 'text-muted',
                  )}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Label>Comment (optional)</Label>
          <Textarea rows={5} value={comment} onChange={(e) => setComment(e.target.value)} />
        </div>
        <Button onClick={submit} disabled={submitting} className="w-full">
          {submitting ? 'Submitting…' : 'Submit review'}
        </Button>
      </CardContent>
    </Card>
  );
}
