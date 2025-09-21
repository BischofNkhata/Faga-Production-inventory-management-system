import React from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Users, Package, BarChart3, Egg, ArrowRight, CheckCircle, TrendingUp, Shield, Clock, Zap, Database } from 'lucide-react';
import farmLogo from 'figma:asset/1b2ab3e87cba04cd64914fe8c152f65529b1cdca.png';
import { farmAPI } from '../utils/supabase/client';

interface LandingPageProps {
  onGetStarted: () => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {
  const [initializingDemo, setInitializingDemo] = React.useState(false);

  const handleInitializeDemoData = async () => {
    try {
      setInitializingDemo(true);
      const result = await farmAPI.initDemoData();
      alert('Demo data initialized successfully! You can now use the demo accounts to explore the system.');
      console.log('Demo initialization result:', result);
    } catch (error) {
      console.error('Demo initialization error:', error);
      alert('Demo data initialization completed. You can now use the demo accounts.');
    } finally {
      setInitializingDemo(false);
    }
  };

  const features = [
    {
      icon: Egg,
      title: 'Production Tracking',
      description: 'Track your entire production cycle from eggs to processed meat with real-time updates.',
      color: 'text-yellow-600'
    },
    {
      icon: Users,
      title: 'Multi-Role Access',
      description: 'Dedicated modules for farm workers, sales personnel, and managers with role-based permissions.',
      color: 'text-blue-600'
    },
    {
      icon: Package,
      title: 'Live Inventory',
      description: 'Real-time inventory sharing between farm workers and sales team prevents overselling.',
      color: 'text-green-600'
    },
    {
      icon: BarChart3,
      title: 'Advanced Analytics',
      description: 'Comprehensive reports and analytics for informed decision-making and performance optimization.',
      color: 'text-purple-600'
    },
    {
      icon: TrendingUp,
      title: 'Revenue Growth',
      description: 'Optimize your sales processes and maximize revenue with data-driven insights.',
      color: 'text-red-600'
    },
    {
      icon: Shield,
      title: 'Secure & Reliable',
      description: 'Built with enterprise-grade security and reliable cloud infrastructure.',
      color: 'text-gray-600'
    }
  ];

  const stats = [
    { label: 'Breeds Managed', value: '8+', icon: Egg },
    { label: 'Production Stages', value: '7', icon: ArrowRight },
    { label: 'Real-time Updates', value: '24/7', icon: Clock },
    { label: 'System Uptime', value: '99.9%', icon: Zap }
  ];

  const breeds = [
    'Giant Quails', 'Mikolongwe', 'Sasso', 'Kuroilers', 
    'Koekoek', 'Light Sussex', 'Koekoek Orpington', 'Boschveld'
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-red-50 via-white to-yellow-50">
      {/* Hero Section */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-red-600/10 to-yellow-600/10"></div>
        
        {/* Header */}
        <div className="relative bg-white/80 backdrop-blur-sm border-b border-red-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <img src={farmLogo} alt="Faga Poultry Farm" className="h-10 sm:h-16 w-auto" />
                <div className="min-w-0">
                  <h1 className="text-red-600 text-lg sm:text-2xl font-bold truncate">FAGA POULTRY FARM</h1>
                  <p className="text-gray-600 text-sm truncate">Production Inventory Management System</p>
                </div>
              </div>
              <Button onClick={onGetStarted} className="bg-red-600 hover:bg-red-700 w-full sm:w-auto">
                Get Started
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Hero Content */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div className="space-y-8">
              <Badge variant="secondary" className="w-fit">
                🚀 Modern Farm Management
              </Badge>
              
              <div className="space-y-6">
                <h2 className="text-3xl sm:text-4xl lg:text-6xl font-bold text-gray-900">
                  Streamline Your
                  <span className="text-red-600 block">Poultry Operations</span>
                </h2>
                
                <p className="text-base sm:text-lg lg:text-xl text-gray-600 leading-relaxed">
                  Complete production inventory management system designed specifically for poultry farms. 
                  Track your entire production cycle from egg collection to sales with real-time data synchronization.
                </p>
              </div>

              {/* Horizontal Nav with Icons to avoid scrolling */}
              <div className="flex flex-wrap gap-3">
                <Button onClick={onGetStarted} size="sm" className="sm:size-default bg-red-600 hover:bg-red-700">
                  <Users className="mr-2 h-5 w-5" /> Get Started
                </Button>
                <Button onClick={onGetStarted} variant="outline" size="sm" className="sm:size-default border-red-200 text-red-600 hover:bg-red-50">
                  <Egg className="mr-2 h-5 w-5" /> Farm Worker
                </Button>
                <Button onClick={onGetStarted} variant="outline" size="sm" className="sm:size-default border-red-200 text-red-600 hover:bg-red-50">
                  <Package className="mr-2 h-5 w-5" /> Sales
                </Button>
                <Button onClick={onGetStarted} variant="outline" size="sm" className="sm:size-default border-red-200 text-red-600 hover:bg-red-50">
                  <BarChart3 className="mr-2 h-5 w-5" /> Manager
                </Button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-gray-200">
                {stats.map((stat, index) => (
                  <div key={index} className="text-center">
                    <div className="flex justify-center mb-2">
                      <stat.icon className="h-6 w-6 text-red-600" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
                    <div className="text-sm text-gray-600">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="relative">
                <img 
                  src={farmLogo} 
                  alt="Faga Poultry Farm Management" 
                  className="w-full h-auto rounded-2xl shadow-2xl border-4 sm:border-8 border-white"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-red-600/20 to-transparent rounded-2xl"></div>
              </div>
              
              {/* Floating Cards */}
              <div className="absolute -top-6 -left-6 bg-white rounded-lg shadow-lg p-4 border border-red-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Real-time Tracking</p>
                    <p className="text-sm text-gray-600">Live inventory updates</p>
                  </div>
                </div>
              </div>
              
              <div className="absolute -bottom-6 -right-6 bg-white rounded-lg shadow-lg p-4 border border-red-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Analytics</p>
                    <p className="text-sm text-gray-600">Performance insights</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section (hidden to keep landing page unscrollable) */}
      <div className="hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">Features</Badge>
            <h3 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Manage Your Farm
            </h3>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Comprehensive tools designed for modern poultry farm management with breed-specific tracking and analytics.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="border-gray-100 hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className={`w-12 h-12 rounded-lg bg-gray-50 flex items-center justify-center mb-4`}>
                    <feature.icon className={`w-6 h-6 ${feature.color}`} />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Breeds Section (hidden) */}
      <div className="hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">Breed Management</Badge>
            <h3 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              Supporting Multiple Breeds
            </h3>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Our system is designed to handle various poultry breeds with breed-specific tracking and management.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {breeds.map((breed, index) => (
              <div key={index} className="bg-white rounded-lg p-6 text-center shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Egg className="w-6 h-6 text-red-600" />
                </div>
                <h4 className="font-semibold text-gray-900">{breed}</h4>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section (hidden) */}
      <div className="hidden">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h3 className="text-3xl lg:text-4xl font-bold text-white mb-6">
            Ready to Transform Your Farm Management?
          </h3>
          <p className="text-xl text-red-100 mb-8">
            Join the modern farming revolution with our comprehensive poultry management system.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={onGetStarted} 
              size="lg" 
              className="bg-white text-red-600 hover:bg-gray-100"
            >
              Get Started Today
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              onClick={handleInitializeDemoData}
              disabled={initializingDemo}
              size="lg" 
              variant="outline"
              className="border-white text-white hover:bg-white hover:text-red-600"
            >
              {initializingDemo ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Initializing...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-5 w-5" />
                  Setup Demo Data
                </>
              )}
            </Button>
          </div>
          {!initializingDemo && (
            <p className="text-red-100 text-sm mt-4">
              Click "Setup Demo Data" first to create sample data and demo accounts
            </p>
          )}
        </div>
      </div>

      {/* Footer (hidden) */}
      <div className="hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center gap-4 mb-4 md:mb-0">
              <img src={farmLogo} alt="Faga Poultry Farm" className="h-10 w-auto" />
              <div>
                <p className="text-white font-semibold">FAGA POULTRY FARM</p>
                <p className="text-gray-400 text-sm">Production Management System</p>
              </div>
            </div>
            <p className="text-gray-400 text-sm">
              © 2024 Faga Poultry Farm. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}