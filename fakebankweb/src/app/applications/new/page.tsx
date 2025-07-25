'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAuthStore } from '@/stores/authStore';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const applicationSchema = z.object({
  consumerId: z.string().min(1, 'Customer ID is required'),
  productType: z.enum(['PERSONAL_LOAN', 'MORTGAGE', 'AUTO_LOAN', 'CREDIT_CARD']),
  requestedAmount: z.number().positive('Amount must be positive'),
  purpose: z.string().min(10, 'Purpose must be at least 10 characters'),
  term: z.number().positive().optional(),
});

type ApplicationForm = z.infer<typeof applicationSchema>;

export default function NewApplicationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useAuthStore(state => state.token);
  
  const [loading, setLoading] = useState(false);
  const customerId = searchParams.get('customerId') || '';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ApplicationForm>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      consumerId: customerId,
      productType: 'PERSONAL_LOAN',
      requestedAmount: 0,
      purpose: '',
      term: undefined,
    },
  });

  const productType = watch('productType');

  const onSubmit = async (data: ApplicationForm) => {
    setLoading(true);
    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token?.accessToken}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to create application');
      }

      const application = await response.json();
      router.push(`/applications/${application.id}`);
    } catch (error) {
      console.error('Failed to create application:', error);
      alert('Failed to create application. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center space-x-4">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">New Application</h1>
          <p className="text-muted-foreground">
            Create a new credit application for a customer
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Application Details</CardTitle>
          <CardDescription>
            Fill in the application information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="consumerId">Customer ID</Label>
              <Input
                id="consumerId"
                placeholder="Enter customer ID"
                {...register('consumerId')}
                disabled={loading}
              />
              {errors.consumerId && (
                <p className="text-sm text-destructive">{errors.consumerId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="productType">Product Type</Label>
              <Select
                value={productType}
                onValueChange={(value) => setValue('productType', value as any)}
                disabled={loading}
              >
                <SelectTrigger id="productType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERSONAL_LOAN">Personal Loan</SelectItem>
                  <SelectItem value="MORTGAGE">Mortgage</SelectItem>
                  <SelectItem value="AUTO_LOAN">Auto Loan</SelectItem>
                  <SelectItem value="CREDIT_CARD">Credit Card</SelectItem>
                </SelectContent>
              </Select>
              {errors.productType && (
                <p className="text-sm text-destructive">{errors.productType.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="requestedAmount">Requested Amount</Label>
              <Input
                id="requestedAmount"
                type="number"
                placeholder="Enter amount"
                {...register('requestedAmount', { valueAsNumber: true })}
                disabled={loading}
              />
              {errors.requestedAmount && (
                <p className="text-sm text-destructive">{errors.requestedAmount.message}</p>
              )}
            </div>

            {productType !== 'CREDIT_CARD' && (
              <div className="space-y-2">
                <Label htmlFor="term">Term (months)</Label>
                <Input
                  id="term"
                  type="number"
                  placeholder="Enter term in months"
                  {...register('term', { valueAsNumber: true })}
                  disabled={loading}
                />
                {errors.term && (
                  <p className="text-sm text-destructive">{errors.term.message}</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="purpose">Purpose</Label>
              <Textarea
                id="purpose"
                placeholder="Describe the purpose of the loan"
                className="min-h-[100px]"
                {...register('purpose')}
                disabled={loading}
              />
              {errors.purpose && (
                <p className="text-sm text-destructive">{errors.purpose.message}</p>
              )}
            </div>

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Application'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}