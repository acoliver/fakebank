'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/stores/authStore';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, CreditCard, FileText } from 'lucide-react';
import type { CustomerProfile } from '@/types';

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const token = useAuthStore(state => state.token);
  
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCustomerProfile = async () => {
      if (!params.id) return;
      
      try {
        const response = await fetch(`/api/customers/${params.id}`, {
          headers: {
            'Authorization': `Bearer ${token?.accessToken}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch customer profile');
        }

        const data = await response.json();
        setProfile(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load customer profile');
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerProfile();
  }, [params.id, token]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]">Loading...</div>;
  }

  if (error || !profile) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="text-center text-muted-foreground">
          {error || 'Customer not found'}
        </div>
      </div>
    );
  }

  const { consumer, accounts, creditRating, applications } = profile;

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
              {consumer.firstName} {consumer.lastName}
            </h1>
            <p className="text-muted-foreground">Customer ID: {consumer.id}</p>
          </div>
        </div>
        <Button onClick={() => router.push(`/applications/new?customerId=${consumer.id}`)}>
          New Application
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center space-x-2 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span>{consumer.email}</span>
            </div>
            <div className="flex items-center space-x-2 text-sm">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span>{consumer.phone}</span>
            </div>
            {consumer.address && (
              <div className="flex items-start space-x-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <div>{consumer.address.street1}</div>
                  {consumer.address.street2 && <div>{consumer.address.street2}</div>}
                  <div>
                    {consumer.address.city}, {consumer.address.state} {consumer.address.zipCode}
                  </div>
                </div>
              </div>
            )}
            {consumer.dateOfBirth && (
              <div className="flex items-center space-x-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>DOB: {new Date(consumer.dateOfBirth).toLocaleDateString()}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Credit Rating</CardTitle>
          </CardHeader>
          <CardContent>
            {creditRating ? (
              <div className="space-y-3">
                <div className="text-3xl font-bold">{creditRating.score}</div>
                <Badge 
                  variant={
                    creditRating.rating === 'EXCELLENT' ? 'default' :
                    creditRating.rating === 'GOOD' ? 'secondary' :
                    creditRating.rating === 'FAIR' ? 'outline' :
                    'destructive'
                  }
                >
                  {creditRating.rating}
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Last updated: {new Date(creditRating.reportDate).toLocaleDateString()}
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">No credit rating available</p>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Account Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Accounts</span>
                <span className="font-medium">{accounts.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Active Applications</span>
                <span className="font-medium">
                  {applications.filter(app => 
                    ['PENDING', 'REVIEW'].includes(app.status)
                  ).length}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Member Since</span>
                <span className="font-medium">
                  {consumer.createdAt ? new Date(consumer.createdAt).getFullYear() : 'N/A'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="accounts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
          <TabsTrigger value="applications">Applications</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Bank Accounts</CardTitle>
              <CardDescription>All accounts associated with this customer</CardDescription>
            </CardHeader>
            <CardContent>
              {accounts.length > 0 ? (
                <div className="space-y-4">
                  {accounts.map((account) => (
                    <div key={account.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-medium">{account.accountNumber}</div>
                        <div className="text-sm text-muted-foreground">
                          {account.type} • {account.status}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">
                          ${account.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Current Balance
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No accounts found</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="applications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Credit Applications</CardTitle>
              <CardDescription>Application history and status</CardDescription>
            </CardHeader>
            <CardContent>
              {applications.length > 0 ? (
                <div className="space-y-4">
                  {applications.map((app) => (
                    <div key={app.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-medium">{app.productType.replace('_', ' ')}</div>
                        <div className="text-sm text-muted-foreground">
                          ${app.requestedAmount.toLocaleString()} • {app.purpose}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={
                          app.status === 'APPROVED' ? 'default' :
                          app.status === 'DECLINED' ? 'destructive' :
                          app.status === 'PENDING' ? 'secondary' :
                          'outline'
                        }>
                          {app.status}
                        </Badge>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => router.push(`/applications/${app.id}`)}
                        >
                          View
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No applications found</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Transaction history across all accounts</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">No recent transactions</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}