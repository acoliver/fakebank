#!/usr/bin/env node

/**
 * Health check script for FakeBank services
 * Verifies all required services are running and accessible
 */

interface ServiceHealth {
  name: string;
  url: string;
  status: 'healthy' | 'unhealthy' | 'unknown';
  responseTime?: number;
  error?: string;
}

const services = [
  { name: 'Security Service', url: 'http://localhost:3001/health' },
  { name: 'Accounts Service', url: 'http://localhost:3002/health' },
  { name: 'Consumer Service', url: 'http://localhost:3000/health' },
  { name: 'Credit Rating Service', url: 'http://localhost:3003/health' },
  { name: 'Risk Assessment Service', url: 'http://localhost:3009/health' },
  { name: 'Customer Portal', url: 'http://localhost:3004/api/health' },
];

async function checkService(service: { name: string; url: string }): Promise<ServiceHealth> {
  const start = Date.now();
  
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    
    const response = await fetch(service.url, {
      signal: controller.signal,
    });
    
    clearTimeout(timeout);
    const responseTime = Date.now() - start;
    
    if (response.ok) {
      return {
        name: service.name,
        url: service.url,
        status: 'healthy',
        responseTime,
      };
    } else {
      return {
        name: service.name,
        url: service.url,
        status: 'unhealthy',
        responseTime,
        error: `HTTP ${response.status}`,
      };
    }
  } catch (error: any) {
    return {
      name: service.name,
      url: service.url,
      status: 'unknown',
      error: error.message,
    };
  }
}

async function main() {
  console.log('=== FakeBank Services Health Check ===');
  console.log(new Date().toISOString());
  console.log('');
  
  const results = await Promise.all(
    services.map(service => checkService(service))
  );
  
  // Display results
  const maxNameLength = Math.max(...results.map(r => r.name.length));
  
  results.forEach(result => {
    const name = result.name.padEnd(maxNameLength);
    const status = result.status.toUpperCase().padEnd(10);
    const statusSymbol = result.status === 'healthy' ? '✓' : '✗';
    const time = result.responseTime ? `${result.responseTime}ms` : '-';
    
    console.log(
      `${statusSymbol} ${name} | ${status} | ${time.padEnd(6)} | ${result.error || ''}`
    );
  });
  
  console.log('');
  
  // Summary
  const healthy = results.filter(r => r.status === 'healthy').length;
  const total = results.length;
  
  console.log(`Summary: ${healthy}/${total} services healthy`);
  
  // Exit code based on health
  if (healthy === total) {
    console.log('All services are healthy! ✓');
    process.exit(0);
  } else {
    console.log('Some services are unhealthy! ✗');
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

export { checkService };