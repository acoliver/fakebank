'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/stores/authStore';
import { Activity, Users, FileText, TrendingUp } from 'lucide-react';

interface DashboardStats {
  totalCustomers: number;
  activeApplications: number;
  todayActivities: number;
  approvalRate: number;
}

export default function DashboardPage() {
  const user = useAuthStore(state => state.user);
  const token = useAuthStore(state => state.token);
  const [stats, setStats] = useState<DashboardStats>({
    totalCustomers: 0,
    activeApplications: 0,
    todayActivities: 0,
    approvalRate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch applications
        const appsResponse = await fetch('/api/applications?status=PENDING', {
          headers: {
            'Authorization': `Bearer ${token?.accessToken}`,
          },
        });
        
        if (appsResponse.ok) {
          const appsData = await appsResponse.json();
          setStats(prev => ({
            ...prev,
            activeApplications: appsData.total || 0,
          }));
        }

        // Simulate other stats for now
        setStats(prev => ({
          ...prev,
          totalCustomers: 1247,
          todayActivities: 42,
          approvalRate: 68,
        }));
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchStats();
    }
  }, [token]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {user?.username}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCustomers.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              +20.1% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Applications</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeApplications}</div>
            <p className="text-xs text-muted-foreground">
              Pending review
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Activities</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayActivities}</div>
            <p className="text-xs text-muted-foreground">
              +12% from yesterday
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approval Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.approvalRate}%</div>
            <p className="text-xs text-muted-foreground">
              +2.5% from last week
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and operations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link href="/customers" className="block p-3 rounded-lg hover:bg-accent transition-colors">
              <div className="font-medium">Search Customers</div>
              <div className="text-sm text-muted-foreground">Find customer accounts and profiles</div>
            </Link>
            <Link href="/applications" className="block p-3 rounded-lg hover:bg-accent transition-colors">
              <div className="font-medium">Review Applications</div>
              <div className="text-sm text-muted-foreground">Process pending credit applications</div>
            </Link>
            <Link href="/applications/new" className="block p-3 rounded-lg hover:bg-accent transition-colors">
              <div className="font-medium">New Application</div>
              <div className="text-sm text-muted-foreground">Create a new credit application</div>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Your recent actions in the system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="text-sm">
                <div className="font-medium">Application #APP-2024-001 reviewed</div>
                <div className="text-muted-foreground">2 hours ago</div>
              </div>
              <div className="text-sm">
                <div className="font-medium">Customer profile updated</div>
                <div className="text-muted-foreground">3 hours ago</div>
              </div>
              <div className="text-sm">
                <div className="font-medium">New application created</div>
                <div className="text-muted-foreground">5 hours ago</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}