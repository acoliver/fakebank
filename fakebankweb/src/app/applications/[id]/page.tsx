'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useAuthStore } from '@/stores/authStore';
import { ArrowLeft, AlertCircle, CheckCircle2, XCircle, Clock } from 'lucide-react';
import type { CreditApplication, RiskAssessment } from '@/types';

interface ApplicationDetail {
  application: CreditApplication;
  assessment?: RiskAssessment;
}

export default function ApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const token = useAuthStore(state => state.token);
  const user = useAuthStore(state => state.user);
  
  const [data, setData] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const userRole = user?.roles?.[0]?.name;
  const canApprove = ['BRANCH_MANAGER', 'SUPERVISOR'].includes(userRole || '');

  useEffect(() => {
    const fetchApplication = async () => {
      if (!params.id) return;
      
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
        setData(data);
      } catch (error) {
        console.error('Failed to fetch application:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchApplication();
  }, [params.id, token]);

  const handleSubmit = async () => {
    if (!data?.application || data.application.status !== 'DRAFT') return;
    
    setSubmitting(true);
    try {
      const response = await fetch(`/api/applications/${params.id}/submit`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token?.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to submit application');
      }

      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error('Failed to submit application:', error);
      alert('Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = () => {
    router.push(`/applications/${params.id}/review`);
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]">Loading...</div>;
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="text-center text-muted-foreground">
          Application not found
        </div>
      </div>
    );
  }

  const { application, assessment } = data;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED': return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'DECLINED': return <XCircle className="h-5 w-5 text-red-500" />;
      case 'PENDING':
      case 'REVIEW': return <Clock className="h-5 w-5 text-yellow-500" />;
      default: return <AlertCircle className="h-5 w-5 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Application Details
            </h1>
            <p className="text-muted-foreground">ID: {application.id}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {getStatusIcon(application.status)}
          <Badge variant={
            application.status === 'APPROVED' ? 'default' :
            application.status === 'DECLINED' ? 'destructive' :
            application.status === 'PENDING' ? 'secondary' :
            'outline'
          }>
            {application.status}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Application Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-sm text-muted-foreground">Product Type</div>
              <div className="font-medium">{application.productType.replace('_', ' ')}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Requested Amount</div>
              <div className="font-medium text-2xl">
                ${application.requestedAmount.toLocaleString()}
              </div>
            </div>
            {application.term && (
              <div>
                <div className="text-sm text-muted-foreground">Term</div>
                <div className="font-medium">{application.term} months</div>
              </div>
            )}
            <div>
              <div className="text-sm text-muted-foreground">Purpose</div>
              <div className="font-medium">{application.purpose}</div>
            </div>
            <Separator />
            <div>
              <div className="text-sm text-muted-foreground">Submitted Date</div>
              <div className="font-medium">
                {application.submittedDate 
                  ? new Date(application.submittedDate).toLocaleString()
                  : 'Not submitted'}
              </div>
            </div>
            {application.decidedDate && (
              <div>
                <div className="text-sm text-muted-foreground">Decision Date</div>
                <div className="font-medium">
                  {new Date(application.decidedDate).toLocaleString()}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {assessment && (
          <Card>
            <CardHeader>
              <CardTitle>Risk Assessment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-muted-foreground">Risk Score</div>
                <div className="font-medium text-2xl">{assessment.riskScore}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Risk Level</div>
                <Badge variant={
                  assessment.riskLevel === 'LOW' ? 'default' :
                  assessment.riskLevel === 'MEDIUM' ? 'secondary' :
                  'destructive'
                }>
                  {assessment.riskLevel}
                </Badge>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Recommendation</div>
                <div className="font-medium">{assessment.recommendation}</div>
              </div>
              {assessment.factors && assessment.factors.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <div className="text-sm text-muted-foreground mb-2">Risk Factors</div>
                    <div className="space-y-2">
                      {assessment.factors.map((factor, index) => (
                        <div key={index} className="text-sm">
                          <span className="font-medium">{factor.category}:</span>{' '}
                          {factor.description}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {application.status === 'DRAFT' && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Draft Application</AlertTitle>
          <AlertDescription>
            This application has not been submitted for assessment yet.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex justify-end space-x-2">
        {application.status === 'DRAFT' && (
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit for Assessment'}
          </Button>
        )}
        {canApprove && ['PENDING', 'REVIEW'].includes(application.status) && (
          <Button onClick={handleReview}>
            Review Application
          </Button>
        )}
      </div>
    </div>
  );
}