'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useAuthStore } from '@/stores/authStore';
import { ArrowLeft, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import type { CreditApplication, RiskAssessment } from '@/types';

export default function ApplicationReviewPage() {
  const params = useParams();
  const router = useRouter();
  const token = useAuthStore(state => state.token);
  const user = useAuthStore(state => state.user);
  
  const [application, setApplication] = useState<CreditApplication | null>(null);
  const [assessment, setAssessment] = useState<RiskAssessment | null>(null);
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState<'approve' | 'decline' | 'review'>('approve');
  const [approvedAmount, setApprovedAmount] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [term, setTerm] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const userRole = user?.roles?.[0]?.name;
  const canApprove = ['BRANCH_MANAGER', 'SUPERVISOR'].includes(userRole || '');

  useEffect(() => {
    if (!canApprove) {
      router.push(`/applications/${params.id}`);
      return;
    }

    const fetchApplication = async () => {
      try {
        const response = await fetch(`/api/applications/${params.id}`, {
          headers: {
            'Authorization': `Bearer ${token?.accessToken}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch application');
        }

        const data = await response.json();
        setApplication(data.application);
        setAssessment(data.assessment);
        
        // Set default values
        setApprovedAmount(data.application.requestedAmount.toString());
        setTerm(data.application.term?.toString() || '12');
      } catch (error) {
        console.error('Failed to fetch application:', error);
        router.push('/applications');
      } finally {
        setLoading(false);
      }
    };

    fetchApplication();
  }, [params.id, token, canApprove, router]);

  const handleSubmit = async () => {
    if (!application) return;
    
    setSubmitting(true);
    try {
      let endpoint = '';
      let body: any = {};

      if (decision === 'approve') {
        endpoint = `/api/applications/${params.id}/approve`;
        body = {
          approvedAmount: parseFloat(approvedAmount),
          interestRate: parseFloat(interestRate),
          term: parseInt(term),
          conditions: reason ? [reason] : [],
        };
      } else if (decision === 'decline') {
        endpoint = `/api/applications/${params.id}/decline`;
        body = { reason };
      } else {
        endpoint = `/api/applications/${params.id}/review`;
        body = { reason };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token?.accessToken}`,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error('Failed to process decision');
      }

      router.push(`/applications/${params.id}`);
    } catch (error) {
      console.error('Failed to process decision:', error);
      alert('Failed to process decision. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]">Loading...</div>;
  }

  if (!application || !canApprove) {
    return null;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center space-x-4">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Review Application</h1>
          <p className="text-muted-foreground">
            Make a decision on application {application.id}
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Application Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="text-sm text-muted-foreground">Product</div>
              <div className="font-medium">{application.productType.replace('_', ' ')}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Requested Amount</div>
              <div className="font-medium">${application.requestedAmount.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Purpose</div>
              <div className="font-medium">{application.purpose}</div>
            </div>
          </CardContent>
        </Card>

        {assessment && (
          <Card>
            <CardHeader>
              <CardTitle>Risk Assessment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="text-sm text-muted-foreground">Risk Score</div>
                <div className="font-medium">{assessment.riskScore}/10</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Risk Level</div>
                <div className="font-medium">{assessment.riskLevel}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">System Recommendation</div>
                <div className="font-medium">{assessment.recommendation}</div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Decision</CardTitle>
          <CardDescription>
            Select your decision and provide details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <RadioGroup value={decision} onValueChange={(value: any) => setDecision(value)}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="approve" id="approve" />
              <Label htmlFor="approve" className="flex items-center cursor-pointer">
                <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                Approve Application
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="decline" id="decline" />
              <Label htmlFor="decline" className="flex items-center cursor-pointer">
                <XCircle className="mr-2 h-4 w-4 text-red-500" />
                Decline Application
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="review" id="review" />
              <Label htmlFor="review" className="flex items-center cursor-pointer">
                <AlertCircle className="mr-2 h-4 w-4 text-yellow-500" />
                Request Manual Review
              </Label>
            </div>
          </RadioGroup>

          {decision === 'approve' && (
            <div className="space-y-4 pt-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="approvedAmount">Approved Amount</Label>
                  <Input
                    id="approvedAmount"
                    type="number"
                    value={approvedAmount}
                    onChange={(e) => setApprovedAmount(e.target.value)}
                    disabled={submitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="interestRate">Interest Rate (%)</Label>
                  <Input
                    id="interestRate"
                    type="number"
                    step="0.01"
                    value={interestRate}
                    onChange={(e) => setInterestRate(e.target.value)}
                    disabled={submitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="term">Term (months)</Label>
                  <Input
                    id="term"
                    type="number"
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    disabled={submitting}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="conditions">Conditions (optional)</Label>
                <Textarea
                  id="conditions"
                  placeholder="Enter any special conditions or notes"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>
          )}

          {(decision === 'decline' || decision === 'review') && (
            <div className="space-y-2 pt-4">
              <Label htmlFor="reason">Reason</Label>
              <Textarea
                id="reason"
                placeholder={
                  decision === 'decline' 
                    ? 'Provide reason for declining the application'
                    : 'Provide reason for requesting manual review'
                }
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={submitting}
                required
              />
            </div>
          )}

          <div className="flex justify-end space-x-2">
            <Button
              variant="outline"
              onClick={() => router.back()}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={
                submitting ||
                (decision === 'approve' && (!approvedAmount || !interestRate || !term)) ||
                ((decision === 'decline' || decision === 'review') && !reason)
              }
            >
              {submitting ? 'Processing...' : 'Submit Decision'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}