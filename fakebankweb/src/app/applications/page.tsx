'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthStore } from '@/stores/authStore';
import { Plus, Eye } from 'lucide-react';
import type { CreditApplication, PaginatedResponse } from '@/types';

export default function ApplicationsPage() {
  const router = useRouter();
  const token = useAuthStore(state => state.token);
  const user = useAuthStore(state => state.user);
  
  const [applications, setApplications] = useState<CreditApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  const userRole = user?.roles?.[0]?.name;
  const canApprove = ['BRANCH_MANAGER', 'SUPERVISOR'].includes(userRole || '');

  useEffect(() => {
    const fetchApplications = async () => {
      setLoading(true);
      try {
        let url = '/api/applications';
        if (activeTab !== 'all') {
          url += `?status=${activeTab.toUpperCase()}`;
        }
        
        const response = await fetch(url, {
          headers: {
            'Authorization': `Bearer ${token?.accessToken}`,
          },
        });

        if (response.ok) {
          const data: PaginatedResponse<CreditApplication> = await response.json();
          setApplications(data.data);
        }
      } catch (error) {
        console.error('Failed to fetch applications:', error);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchApplications();
    }
  }, [token, activeTab]);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'APPROVED': return 'default';
      case 'DECLINED': return 'destructive';
      case 'PENDING': return 'secondary';
      case 'REVIEW': return 'outline';
      case 'DRAFT': return 'secondary';
      default: return 'outline';
    }
  };

  const formatDate = (date?: Date | string) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Credit Applications</h1>
          <p className="text-muted-foreground">
            Manage and review credit applications
          </p>
        </div>
        <Button onClick={() => router.push('/applications/new')}>
          <Plus className="mr-2 h-4 w-4" />
          New Application
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All Applications</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="review">Under Review</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="declined">Declined</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Applications</CardTitle>
              <CardDescription>
                {loading ? 'Loading...' : `${applications.length} applications`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading applications...
                </div>
              ) : applications.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No applications found
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Application ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {applications.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-medium">
                          {app.id.slice(0, 8)}...
                        </TableCell>
                        <TableCell>{app.consumerId.slice(0, 8)}...</TableCell>
                        <TableCell>{app.productType.replace('_', ' ')}</TableCell>
                        <TableCell>${app.requestedAmount.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(app.status)}>
                            {app.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(app.submittedDate)}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => router.push(`/applications/${app.id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {canApprove && app.status === 'PENDING' && (
                              <Button
                                size="sm"
                                onClick={() => router.push(`/applications/${app.id}/review`)}
                              >
                                Review
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}