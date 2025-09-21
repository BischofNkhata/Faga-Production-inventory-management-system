import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { ShoppingCart, Package, TrendingUp, Users, Eye, Plus, Search } from 'lucide-react';
import { farmAPI } from '../utils/supabase/client';
import { formatMWK } from '../utils/format';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend } from './ui/chart';
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export function SalesModule() {
  const [selectedProduct, setSelectedProduct] = useState('');
  const [orderForm, setOrderForm] = useState({
    customer: '',
    product: '',
    breed: '',
    quantity: '',
    price: ''
  });

  const [inventory, setInventory] = useState([]);
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load all data in parallel
      const [inventoryResult, ordersResult, analyticsResult] = await Promise.all([
        farmAPI.getInventory().catch(() => ({ inventory: [] })),
        farmAPI.getOrders().catch(() => ({ orders: [] })),
        farmAPI.getAnalytics().catch(() => ({ analytics: null }))
      ]);

      setInventory(inventoryResult.inventory || []);
      setOrders(ordersResult.orders || []);
      setAnalytics(analyticsResult.analytics);
    } catch (error) {
      console.error('Error loading sales data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderForm.customer || !orderForm.product || !orderForm.quantity || !orderForm.price) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      await farmAPI.createOrder(
        orderForm.customer,
        orderForm.product,
        orderForm.breed,
        orderForm.quantity,
        orderForm.price
      );
      
      // Reload data
      const [ordersResult, analyticsResult] = await Promise.all([
        farmAPI.getOrders(),
        farmAPI.getAnalytics()
      ]);
      
      setOrders(ordersResult.orders || []);
      setAnalytics(analyticsResult.analytics);
      
      // Reset form and close dialog
      setOrderForm({ customer: '', product: '', breed: '', quantity: '', price: '' });
      setDialogOpen(false);
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Failed to create order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      setLoading(true);
      await farmAPI.updateOrder(orderId, newStatus);
      
      // Reload orders
      const result = await farmAPI.getOrders();
      setOrders(result.orders || []);
      
      alert('Order status updated successfully!');
    } catch (error) {
      console.error('Error updating order:', error);
      alert(`Failed to update order: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (confirm('Are you sure you want to delete this order?')) {
      try {
        setLoading(true);
        await farmAPI.deleteOrder(orderId);
        
        // Reload orders
        const result = await farmAPI.getOrders();
        setOrders(result.orders || []);
        
        alert('Order deleted successfully!');
      } catch (error) {
        console.error('Error deleting order:', error);
        alert(`Failed to delete order: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleEditPrice = async (product: string, breed: string) => {
    const current = inventory.find((i) => i.product === product && (i.breed || 'Mixed') === (breed || 'Mixed')) as any
    const newPrice = prompt(`Set new price per ${current?.unit || 'unit'} for ${product}${breed ? ' - ' + breed : ''}:`, current ? String(current.price) : '')
    if (newPrice === null) return
    try {
      setLoading(true)
      await farmAPI.updatePrice(product, breed, newPrice)
      const inv = await farmAPI.getInventory()
      setInventory(inv.inventory || [])
      alert('Price updated!')
    } catch (error) {
      console.error('Error updating price:', error)
      alert('Failed to update price.')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateReceipt = (order: any) => {
    const win = window.open('', '_blank')
    if (!win) return
    const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Receipt ${order.id}</title>
<style>body{font-family:Arial,sans-serif;padding:24px;} h1{color:#b91c1c;} .row{margin:6px 0;} .k{color:#555}</style>
</head><body>
<h1>FAGA POULTRY FARM</h1>
<h2>Sales Receipt</h2>
<div class="row"><span class="k">Receipt #:</span> ${order.id}</div>
<div class="row"><span class="k">Customer:</span> ${order.customer}</div>
<div class="row"><span class="k">Product:</span> ${order.product}</div>
<div class="row"><span class="k">Quantity:</span> ${order.quantity}</div>
<div class="row"><span class="k">Total Value:</span> MWK ${order.value?.toLocaleString?.() || order.value}</div>
<div class="row"><span class="k">Status:</span> ${order.status}</div>
<p style="margin-top:24px;">Thank you for your business!</p>
<script>window.print()</script>
</body></html>`
    win.document.write(html)
    win.document.close()
  }

  const filteredInventory = selectedProduct && selectedProduct !== 'all' 
    ? inventory.filter(item => item.product.toLowerCase().includes(selectedProduct.toLowerCase()))
    : inventory;

  // Mock customers data (could be stored in backend later)
  const customers = [
    { id: 1, name: 'Green Valley Restaurant', type: 'Restaurant', orders: 12, value: 2450 },
    { id: 2, name: 'Fresh Market Ltd', type: 'Retailer', orders: 8, value: 1800 },
    { id: 3, name: 'John Farmer', type: 'Individual', orders: 5, value: 650 },
    { id: 4, name: 'City Butchery', type: 'Butchery', orders: 15, value: 3200 }
  ];

  const recentOrders = orders;

  const salesData = analytics ? analytics.salesData : [
    { period: 'Today', eggs: 145, chicks: 25, birds: 12, meat: 45, revenue: 1250 },
    { period: 'This Week', eggs: 980, chicks: 180, birds: 85, meat: 220, revenue: 6800 },
    { period: 'This Month', eggs: 4200, chicks: 650, birds: 280, meat: 890, revenue: 24500 }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Sales Dashboard</h2>
        <div className="flex gap-2">
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-red-600 hover:bg-red-700">
                <Plus className="w-4 h-4 mr-2" />
                New Order
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Order</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleOrderSubmit} className="space-y-4">
                <div>
                  <Label>Customer</Label>
                  <Input
                    value={orderForm.customer}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, customer: e.target.value }))}
                    placeholder="Customer name"
                  />
                </div>
                <div>
                  <Label>Product</Label>
                  <Select value={orderForm.product} onValueChange={(value) => setOrderForm(prev => ({ ...prev, product: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Eggs">Eggs</SelectItem>
                      <SelectItem value="Day-old Chicks">Day-old Chicks</SelectItem>
                      <SelectItem value="Juvenile Birds">Juvenile Birds</SelectItem>
                      <SelectItem value="Adult Birds">Adult Birds</SelectItem>
                      <SelectItem value="Processed Meat">Processed Meat</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Breed (Optional)</Label>
                  <Input
                    value={orderForm.breed}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, breed: e.target.value }))}
                    placeholder="Breed (optional)"
                  />
                </div>
                <div>
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    value={orderForm.quantity}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, quantity: e.target.value }))}
                    placeholder="Quantity"
                  />
                </div>
                <div>
                  <Label>Price per Unit</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={orderForm.price}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="Price per unit"
                  />
                </div>
                <Button type="submit" className="w-full bg-red-600 hover:bg-red-700" disabled={loading}>
                  {loading ? 'Creating...' : 'Create Order'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="inventory" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 gap-2">
          <TabsTrigger value="inventory" className="flex items-center gap-2"><Package className="w-4 h-4" /> Live Inventory</TabsTrigger>
          <TabsTrigger value="orders" className="flex items-center gap-2"><ShoppingCart className="w-4 h-4" /> Orders</TabsTrigger>
          <TabsTrigger value="customers" className="flex items-center gap-2"><Users className="w-4 h-4" /> Customers</TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="inventory" className="space-y-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input placeholder="Search products..." className="pl-10" />
            </div>
            <Select value={selectedProduct} onValueChange={setSelectedProduct}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by product" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Products</SelectItem>
                <SelectItem value="eggs">Eggs</SelectItem>
                <SelectItem value="chicks">Day-old Chicks</SelectItem>
                <SelectItem value="birds">Birds</SelectItem>
                <SelectItem value="meat">Processed Meat</SelectItem>
                <SelectItem value="manure">Manure</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4">
            {filteredInventory.map((item, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                        <Package className="w-6 h-6 text-red-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{item.product} - {item.breed}</h3>
                        <p className="text-sm text-gray-600">{formatMWK(item.price)} per {item.unit}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-4">
                      <div className="text-right">
                        <p className="font-semibold">{item.available} {item.unit}s</p>
                        {item.available > 100 ? (
                          <Badge className="bg-green-600 text-white">Good</Badge>
                        ) : item.available > 50 ? (
                          <Badge className="bg-yellow-500 text-white">Warning</Badge>
                        ) : (
                          <Badge className="bg-red-600 text-white">High Warning</Badge>
                        )}
                      </div>
                      <Button size="sm" variant="outline" onClick={() => handleEditPrice(item.product, item.breed)}>
                        Edit Price
                      </Button>
                      <Button size="sm" className="bg-red-600 hover:bg-red-700">
                        <ShoppingCart className="w-4 h-4 mr-1" />
                        Order
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="orders" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="w-full overflow-x-auto">
                <div className="min-w-[720px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentOrders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-medium">{order.id}</TableCell>
                          <TableCell>{order.customer}</TableCell>
                          <TableCell>{order.product}</TableCell>
                          <TableCell>{order.quantity}</TableCell>
                          <TableCell>{formatMWK(order.value)}</TableCell>
                          <TableCell>
                            <Select 
                              value={order.status} 
                              onValueChange={(value) => handleUpdateOrderStatus(order.id, value)}
                              disabled={loading}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="confirmed">Confirmed</SelectItem>
                                <SelectItem value="delivered">Delivered</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={() => handleGenerateReceipt(order)}>
                                Receipt
                              </Button>
                              <Button size="sm" variant="outline">
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant="destructive" 
                                onClick={() => handleDeleteOrder(order.id)}
                                disabled={loading}
                              >
                                Delete
                              </Button>
                            </div>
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

        <TabsContent value="customers" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {customers.map((customer) => (
              <Card key={customer.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Users className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{customer.name}</h3>
                        <p className="text-sm text-gray-600">{customer.type}</p>
                      </div>
                    </div>
                    <Badge variant="secondary">{customer.orders} orders</Badge>
                  </div>
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Total Value:</span>
                      <span className="font-semibold">{formatMWK(customer.value)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid md:grid-cols-3 gap-6 mb-6">
            {salesData.map((data, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                    {data.period}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Eggs:</span>
                      <span className="font-medium">{data.eggs}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Chicks:</span>
                      <span className="font-medium">{data.chicks}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Birds:</span>
                      <span className="font-medium">{data.birds}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Meat (kg):</span>
                      <span className="font-medium">{data.meat}</span>
                    </div>
                    <div className="flex justify-between font-semibold pt-2 border-t">
                      <span>Revenue:</span>
                      <span className="text-green-600">{formatMWK(data.revenue)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Sales Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="w-full">
                  {/* Simple Revenue by Period Bar Chart */}
                  <div className="w-full">
                    <div className="h-64">
                      <ChartContainer
                        config={{
                          revenue: { label: 'Revenue', color: 'rgb(22, 163, 74)' }, // green
                        }}
                        className="w-full"
                      >
                        <BarChart data={salesData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="period" />
                          <YAxis />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4,4,0,0]} />
                          <ChartLegend />
                        </BarChart>
                      </ChartContainer>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-green-50 rounded">
                  <div>
                    <h4 className="font-semibold text-green-800">Best Performing Product</h4>
                    <p className="text-sm text-green-600">Eggs - 4,200 sold this month</p>
                  </div>
                  <Badge className="bg-green-600">+15% vs last month</Badge>
                </div>
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded">
                  <div>
                    <h4 className="font-semibold text-blue-800">Top Customer</h4>
                    <p className="text-sm text-blue-600">City Butchery - {formatMWK(3200)} total value</p>
                  </div>
                  <Badge className="bg-blue-600">15 orders</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}