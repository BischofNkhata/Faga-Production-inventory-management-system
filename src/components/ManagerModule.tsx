import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { 
  BarChart3, TrendingUp, AlertTriangle, CheckCircle, 
  Calendar, DollarSign, Package, Users, Activity,
  Thermometer, Clock, ArrowUp, ArrowDown 
} from 'lucide-react';
import { farmAPI } from '../utils/supabase/client';
import { formatMWK } from '../utils/format';

export function ManagerModule() {
  const [selectedPeriod, setSelectedPeriod] = useState('week');
  const [analytics, setAnalytics] = useState(null);
  const [batches, setBatches] = useState([]);
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleGenerateReport = () => {
    try {
      const lines: string[] = []
      lines.push('Section,Field1,Field2,Field3,Field4')
      lines.push('Inventory,Product,Breed,Price,Available')
      inventory.forEach((i: any) => {
        lines.push(`Inventory,${i.product},${i.breed || ''},${i.price},${i.available}`)
      })
      lines.push('Orders,OrderID,Customer,Product,Quantity,Value,Status')
      orders.forEach((o: any) => {
        lines.push(`Orders,${o.id},${o.customer},${o.product},${o.quantity},${o.value},${o.status}`)
      })
      const csv = lines.join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `faga-report-${new Date().toISOString().slice(0,10)}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error('Report generation failed', e)
      alert('Failed to generate report')
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load all management data in parallel
      const [analyticsResult, batchesResult, ordersResult, inventoryResult] = await Promise.all([
        farmAPI.getAnalytics().catch(() => ({ analytics: null })),
        farmAPI.getActiveBatches().catch(() => ({ batches: [] })),
        farmAPI.getOrders().catch(() => ({ orders: [] })),
        farmAPI.getInventory().catch(() => ({ inventory: [] }))
      ]);

      setAnalytics(analyticsResult.analytics);
      setBatches(batchesResult.batches || []);
      setOrders(ordersResult.orders || []);
      setInventory(inventoryResult.inventory || []);
    } catch (error) {
      console.error('Error loading management data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate KPIs from real data
  const kpiData = analytics ? [
    { title: 'Total Revenue', value: `${formatMWK(analytics.revenue?.month || 0)}`, change: '+12%', trend: 'up', color: 'text-green-600' },
    { title: 'Active Batches', value: `${analytics.activeBatches || 0}`, change: '+3', trend: 'up', color: 'text-blue-600' },
    { title: 'Total Birds', value: `${analytics.totalBirds || 0}`, change: '+150', trend: 'up', color: 'text-purple-600' },
    { title: 'Mortality Rate', value: analytics.totalBirds > 0 ? `${((analytics.totalMortality / analytics.totalBirds) * 100).toFixed(1)}%` : '0%', change: '-0.5%', trend: 'down', color: 'text-red-600' }
  ] : [
    { title: 'Total Revenue', value: formatMWK(24500), change: '+12%', trend: 'up', color: 'text-green-600' },
    { title: 'Active Batches', value: '18', change: '+3', trend: 'up', color: 'text-blue-600' },
    { title: 'Mortality Rate', value: '2.1%', change: '-0.5%', trend: 'down', color: 'text-red-600' },
    { title: 'Capacity Utilization', value: '87%', change: '+5%', trend: 'up', color: 'text-orange-600' }
  ];

  const facilityData = [
    { facility: 'Incubators', capacity: 5, occupied: 4, utilization: 80, status: 'optimal' },
    { facility: 'Brooders', capacity: 8, occupied: 6, utilization: 75, status: 'optimal' },
    { facility: 'Juvenile Housing', capacity: 12, occupied: 10, utilization: 83, status: 'optimal' },
    { facility: 'Adult Housing', capacity: 15, occupied: 14, utilization: 93, status: 'near-capacity' },
    { facility: 'Layers Housing', capacity: 10, occupied: 9, utilization: 90, status: 'optimal' }
  ];

  const breedPerformance = [
    { breed: 'Mikolongwe', batches: 4, mortality: 1.8, revenue: 5200, hatchRate: 92 },
    { breed: 'Sasso', batches: 3, mortality: 2.3, revenue: 4100, hatchRate: 89 },
    { breed: 'Kuroilers', batches: 2, mortality: 1.5, revenue: 3800, hatchRate: 94 },
    { breed: 'Light Sussex', batches: 3, mortality: 2.1, revenue: 4500, hatchRate: 90 },
    { breed: 'Giant Quails', batches: 6, mortality: 3.2, revenue: 6900, hatchRate: 85 }
  ];

  const alerts = [
    { type: 'warning', message: 'Adult housing at 93% capacity', priority: 'high' },
    { type: 'info', message: 'Batch K-001 ready for processing', priority: 'medium' },
    { type: 'success', message: 'All incubators operating normally', priority: 'low' },
    { type: 'warning', message: 'Giant Quail mortality above threshold', priority: 'high' }
  ];

  const pendingApprovals = [
    { id: 'APP001', type: 'High-value Sale', description: 'City Butchery - MWK 2,500 order', amount: 2500 },
    { id: 'APP002', type: 'Production Plan', description: 'Q1 2024 Breeding Schedule', amount: null },
    { id: 'APP003', type: 'Equipment Purchase', description: 'New Incubator Unit', amount: 5000 }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Farm Manager Dashboard</h2>
        <div className="flex items-center gap-4">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
            </SelectContent>
          </Select>
          <Button className="bg-red-600 hover:bg-red-700" onClick={handleGenerateReport}>
            <Calendar className="w-4 h-4 mr-2" />
            Generate Report
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-6">
        {kpiData.map((kpi, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{kpi.title}</p>
                  <p className="text-2xl font-bold">{kpi.value}</p>
                </div>
                <div className={`flex items-center gap-1 text-sm ${kpi.color}`}>
                  {kpi.trend === 'up' ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
                  {kpi.change}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            System Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {alerts.map((alert, index) => (
              <div key={index} className={`flex items-center justify-between p-3 rounded border-l-4 ${
                alert.type === 'warning' ? 'bg-yellow-50 border-yellow-400' :
                alert.type === 'success' ? 'bg-green-50 border-green-400' :
                'bg-blue-50 border-blue-400'
              }`}>
                <div className="flex items-center gap-3">
                  {alert.type === 'warning' && <AlertTriangle className="w-5 h-5 text-yellow-600" />}
                  {alert.type === 'success' && <CheckCircle className="w-5 h-5 text-green-600" />}
                  {alert.type === 'info' && <Activity className="w-5 h-5 text-blue-600" />}
                  <span>{alert.message}</span>
                </div>
                {alert.priority === 'high' ? (
                  <Badge className="bg-red-600 text-white">High Warning</Badge>
                ) : alert.priority === 'medium' ? (
                  <Badge className="bg-yellow-500 text-white">Warning</Badge>
                ) : (
                  <Badge className="bg-green-600 text-white">Good</Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="facilities" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 gap-2">
          <TabsTrigger value="facilities" className="flex items-center gap-2"><Package className="w-4 h-4" /> Facilities</TabsTrigger>
          <TabsTrigger value="performance" className="flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Performance</TabsTrigger>
          <TabsTrigger value="approvals" className="flex items-center gap-2"><CheckCircle className="w-4 h-4" /> Approvals</TabsTrigger>
          <TabsTrigger value="planning" className="flex items-center gap-2"><Calendar className="w-4 h-4" /> Planning</TabsTrigger>
        </TabsList>

        <TabsContent value="facilities" className="space-y-6">
          <div className="grid gap-4">
            {facilityData.map((facility, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-semibold">{facility.facility}</h3>
                      <p className="text-sm text-gray-600">
                        {facility.occupied} of {facility.capacity} units occupied
                      </p>
                    </div>
                    {facility.status === 'near-capacity' ? (
                      <Badge className="bg-yellow-500 text-white">Warning</Badge>
                    ) : (
                      <Badge className="bg-green-600 text-white">Good</Badge>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Utilization</span>
                      <span>{facility.utilization}%</span>
                    </div>
                    <Progress 
                      value={facility.utilization} 
                      className={`h-3 ${facility.utilization > 90 ? 'text-red-600' : 'text-green-600'}`}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Breed Performance Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="w-full overflow-x-auto">
                <div className="min-w-[720px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Breed</TableHead>
                        <TableHead>Active Batches</TableHead>
                        <TableHead>Mortality Rate</TableHead>
                        <TableHead>Hatch Rate</TableHead>
                        <TableHead>Revenue</TableHead>
                        <TableHead>Performance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {breedPerformance.map((breed, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium">{breed.breed}</TableCell>
                          <TableCell>{breed.batches}</TableCell>
                          <TableCell>
                            <span className={breed.mortality > 2.5 ? 'text-red-600' : 'text-green-600'}>
                              {breed.mortality}%
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={breed.hatchRate > 90 ? 'text-green-600' : 'text-yellow-600'}>
                              {breed.hatchRate}%
                            </span>
                          </TableCell>
                          <TableCell>{formatMWK(breed.revenue)}</TableCell>
                          <TableCell>
                            <Badge variant={
                              breed.mortality < 2 && breed.hatchRate > 90 ? 'default' :
                              breed.mortality < 3 && breed.hatchRate > 85 ? 'secondary' :
                              'destructive'
                            }>
                              {breed.mortality < 2 && breed.hatchRate > 90 ? 'Excellent' :
                               breed.mortality < 3 && breed.hatchRate > 85 ? 'Good' : 'Needs Attention'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approvals" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pending Approvals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingApprovals.map((approval) => (
                  <div key={approval.id} className="flex items-center justify-between p-4 border rounded">
                    <div>
                      <h4 className="font-semibold">{approval.type}</h4>
                      <p className="text-sm text-gray-600">{approval.description}</p>
                      {approval.amount && (
                        <p className="text-sm font-medium text-green-600">{formatMWK(approval.amount)}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="text-red-600 border-red-600">
                        Reject
                      </Button>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700">
                        Approve
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="planning" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Production Forecast</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
                    <div>
                      <h4 className="font-semibold">Next 30 Days</h4>
                      <p className="text-sm text-gray-600">Expected output</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">2,400 birds</p>
                      <p className="text-sm text-gray-600">18 batches</p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded">
                    <div>
                      <h4 className="font-semibold">Revenue Projection</h4>
                      <p className="text-sm text-gray-600">Based on current trends</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">{formatMWK(28000)}</p>
                      <p className="text-sm text-gray-600">+14% vs last month</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Capacity Planning</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-yellow-50 rounded">
                    <div>
                      <h4 className="font-semibold">Bottleneck Alert</h4>
                      <p className="text-sm text-gray-600">Adult housing nearing capacity</p>
                    </div>
                    <Badge variant="destructive">Action Needed</Badge>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
                    <div>
                      <h4 className="font-semibold">Recommended Action</h4>
                      <p className="text-sm text-gray-600">Process ready batches or expand housing</p>
                    </div>
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                      Plan
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}