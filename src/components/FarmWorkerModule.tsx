import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import { Egg, Clock, ArrowRight, Thermometer, AlertCircle, Trash2 } from 'lucide-react';
import { farmAPI } from '../utils/supabase/client';

// Mock data
const breeds = [
  'Giant Quails', 'Mikolongwe', 'Sasso', 'Kuroilers', 
  'Koekoek', 'Light Sussex', 'Koekoek Orpington', 'Boschveld'
];

const facilities = {
  'egg-storage': 'Egg Storage Room',
  'incubator': 'Incubators',
  'brooder': 'Brooders',
  'juvenile': 'Juvenile Housing',
  'adult': 'Adult Housing',
  'layers': 'Layers Housing'
};

export function FarmWorkerModule() {
  const [eggCollection, setEggCollection] = useState({
    breed: '',
    count: '',
    timestamp: new Date().toISOString().slice(0, 16)
  });

  const [todayCollections, setTodayCollections] = useState([]);
  const [incubationData, setIncubationData] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);

  // New forms state
  const [incubationForm, setIncubationForm] = useState({
    breed: '',
    eggCount: '',
    incubatorId: '1',
  });
  const [hatchForm, setHatchForm] = useState({
    breed: '',
    hatched: '',
  });
  const [manureForm, setManureForm] = useState({
    bags: '',
    weightKg: '',
    source: 'adult',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load all data in parallel
      const [collectionsResult, incubationsResult, batchesResult] = await Promise.all([
        farmAPI.getTodayCollections().catch(() => ({ collections: [] })),
        farmAPI.getActiveIncubations().catch(() => ({ incubations: [] })),
        farmAPI.getActiveBatches().catch(() => ({ batches: [] }))
      ]);

      setTodayCollections(collectionsResult.collections || []);
      setIncubationData(incubationsResult.incubations || []);
      setBatches(batchesResult.batches || []);
    } catch (error) {
      console.error('Error loading farm data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEggCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (eggCollection.breed && eggCollection.count) {
      try {
        setLoading(true);
        await farmAPI.recordEggCollection(eggCollection.breed, eggCollection.count, eggCollection.timestamp);
        
        // Reload today's collections
        const result = await farmAPI.getTodayCollections();
        setTodayCollections(result.collections || []);
        
        setEggCollection({ breed: '', count: '', timestamp: new Date().toISOString().slice(0, 16) });
      } catch (error) {
        console.error('Error recording egg collection:', error);
        alert('Failed to record egg collection. Please try again.');
      } finally {
        setLoading(false);
      }
    }
  };

  // Start incubation: transfer eggs to incubator and refresh list
  const handleStartIncubation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incubationForm.breed || !incubationForm.eggCount || !incubationForm.incubatorId) {
      alert('Please fill in all incubation fields');
      return;
    }
    // Capacity validation: 12,000 for Giant Quails; 4,000 for chicken breeds
    const eggs = parseInt(incubationForm.eggCount);
    if (isNaN(eggs) || eggs <= 0) {
      alert('Egg count must be a positive number');
      return;
    }
    const isQuail = (incubationForm.breed || '').toLowerCase().includes('quail');
    const cap = isQuail ? 12000 : 4000;
    if (eggs > cap) {
      alert(`Capacity exceeded for this incubator. Max allowed is ${cap.toLocaleString()} eggs for ${isQuail ? 'Giant Quails' : 'chicken breeds'}.`);
      return;
    }
    try {
      setLoading(true);
      await farmAPI.startIncubation(incubationForm.breed, incubationForm.eggCount, incubationForm.incubatorId);
      const result = await farmAPI.getActiveIncubations();
      setIncubationData(result.incubations || []);
      setIncubationForm({ breed: '', eggCount: '', incubatorId: '1' });
    } catch (error) {
      console.error('Error starting incubation:', error);
      alert('Failed to start incubation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Record hatch output: creates a brooder batch and shows success rate
  const handleRecordHatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hatchForm.breed || !hatchForm.hatched) {
      alert('Please provide breed and number hatched');
      return;
    }
    const hatched = parseInt(hatchForm.hatched);
    if (isNaN(hatched) || hatched <= 0) {
      alert('Hatched count must be a positive number');
      return;
    }

    try {
      setLoading(true);
      // Calculate total eggs in incubators for this breed to show success rate guidance
      const eggsForBreed = incubationData
        .filter((i: any) => (i.breed || '').toLowerCase() === hatchForm.breed.toLowerCase())
        .reduce((sum: number, i: any) => sum + (parseInt(i.eggCount || i.eggs || 0) || 0), 0);
      const success = eggsForBreed > 0 ? ((hatched / eggsForBreed) * 100).toFixed(1) : '—';

      // Create new batch in brooder
      await farmAPI.createBatch(hatchForm.breed, String(hatched), 'brooder');

      // Refresh batches and incubations
      const [batchesResult, incResult] = await Promise.all([
        farmAPI.getActiveBatches(),
        farmAPI.getActiveIncubations(),
      ]);
      setBatches(batchesResult.batches || []);
      setIncubationData(incResult.incubations || []);

      alert(`Hatch recorded. Success rate: ${success}%`);
      setHatchForm({ breed: '', hatched: '' });
    } catch (error) {
      console.error('Error recording hatch:', error);
      alert('Failed to record hatch. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleMoveBatch = async (batchId: string, newFacility: string) => {
    try {
      setLoading(true);
      await farmAPI.moveBatch(batchId, newFacility);
      
      // Reload batches
      const result = await farmAPI.getActiveBatches();
      setBatches(result.batches || []);
    } catch (error) {
      console.error('Error moving batch:', error);
      alert('Failed to move batch. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecordDeaths = async (batchId: string) => {
    const deathCount = prompt('Enter number of deaths:');
    const cause = prompt('Enter cause of death (optional):') || 'Unknown';
    
    if (deathCount && !isNaN(parseInt(deathCount))) {
      try {
        setLoading(true);
        await farmAPI.recordDeaths(batchId, deathCount, cause);
        
        // Reload batches
        const result = await farmAPI.getActiveBatches();
        setBatches(result.batches || []);
      } catch (error) {
        console.error('Error recording deaths:', error);
        alert('Failed to record deaths. Please try again.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleProcessBatch = async (batchId: string) => {
    const weight = prompt('Enter processed weight (kg):');
    
    if (weight && !isNaN(parseFloat(weight)) && parseFloat(weight) > 0) {
      try {
        setLoading(true);
        await farmAPI.processLivestock(batchId, weight);
        
        // Reload batches
        const result = await farmAPI.getActiveBatches();
        setBatches(result.batches || []);
        
        alert('Batch processed successfully!');
      } catch (error) {
        console.error('Error processing batch:', error);
        alert(`Failed to process batch: ${error.message}`);
      } finally {
        setLoading(false);
      }
    } else if (weight !== null) {
      alert('Please enter a valid weight');
    }
  };

  const handleRecordManure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manureForm.bags) {
      alert('Please enter number of bags');
      return;
    }
    try {
      setLoading(true);
      await farmAPI.recordManure(manureForm.bags, manureForm.weightKg, manureForm.source);
      setManureForm({ bags: '', weightKg: '', source: 'adult' });
      alert('Manure recorded and added to inventory!');
    } catch (error) {
      console.error('Error recording manure:', error);
      alert('Failed to record manure. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Farm Worker Dashboard</h2>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Clock className="w-4 h-4" />
          Last updated: {new Date().toLocaleString()}
        </div>
      </div>

      <Tabs defaultValue="egg-collection" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 gap-2">
          <TabsTrigger value="egg-collection" className="flex items-center gap-2"><Egg className="w-4 h-4" /> Egg Collection</TabsTrigger>
          <TabsTrigger value="incubation" className="flex items-center gap-2"><Thermometer className="w-4 h-4" /> Incubation</TabsTrigger>
          <TabsTrigger value="batches" className="flex items-center gap-2"><Clock className="w-4 h-4" /> Batch Tracking</TabsTrigger>
          <TabsTrigger value="processing" className="flex items-center gap-2"><ArrowRight className="w-4 h-4" /> Processing</TabsTrigger>
        </TabsList>

        <TabsContent value="egg-collection" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Egg className="w-5 h-5 text-yellow-600" />
                  Record Egg Collection
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleEggCollection} className="space-y-4">
                  <div>
                    <Label htmlFor="breed">Breed</Label>
                    <Select value={eggCollection.breed} onValueChange={(value) => setEggCollection(prev => ({ ...prev, breed: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select breed" />
                      </SelectTrigger>
                      <SelectContent>
                        {breeds.map(breed => (
                          <SelectItem key={breed} value={breed}>{breed}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="count">Egg Count</Label>
                    <Input
                      id="count"
                      type="number"
                      value={eggCollection.count}
                      onChange={(e) => setEggCollection(prev => ({ ...prev, count: e.target.value }))}
                      placeholder="Enter number of eggs collected"
                    />
                  </div>
                  <div>
                    <Label htmlFor="timestamp">Collection Time</Label>
                    <Input
                      id="timestamp"
                      type="datetime-local"
                      value={eggCollection.timestamp}
                      onChange={(e) => setEggCollection(prev => ({ ...prev, timestamp: e.target.value }))}
                    />
                  </div>
                  <Button type="submit" className="w-full bg-red-600 hover:bg-red-700">
                    Record Collection
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Today's Collections</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {todayCollections.length > 0 ? todayCollections.map((collection, index) => (
                    <div key={collection.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">{collection.breed}</span>
                        <p className="text-sm text-gray-600">
                          {new Date(collection.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                      <Badge variant="secondary">{collection.count} eggs</Badge>
                    </div>
                  )) : (
                    <div className="text-center py-4 text-gray-500">
                      No collections recorded today
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="incubation" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Start Incubation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Thermometer className="w-5 h-5 text-orange-600" />
                  Start Incubation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleStartIncubation} className="space-y-4">
                  <div>
                    <Label>Breed</Label>
                    <Select value={incubationForm.breed} onValueChange={(v) => setIncubationForm(prev => ({ ...prev, breed: v }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select breed" />
                      </SelectTrigger>
                      <SelectContent>
                        {breeds.map(b => (<SelectItem key={b} value={b}>{b}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Egg Count</Label>
                    <Input type="number" value={incubationForm.eggCount} onChange={(e) => setIncubationForm(prev => ({ ...prev, eggCount: e.target.value }))} placeholder="Number of eggs" />
                  </div>
                  <div>
                    <Label>Incubator</Label>
                    <Select value={incubationForm.incubatorId} onValueChange={(v) => setIncubationForm(prev => ({ ...prev, incubatorId: v }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select incubator" />
                      </SelectTrigger>
                      <SelectContent>
                        {[1,2,3,4,5].map(n => (<SelectItem key={n} value={String(n)}>Incubator {n}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="text-xs text-gray-600">
                    Capacity note: Chicken breeds up to 4,000 eggs per incubator; Giant Quails up to 12,000.
                  </div>
                  <Button type="submit" className="w-full bg-red-600 hover:bg-red-700" disabled={loading}>Start Incubation</Button>
                </form>
              </CardContent>
            </Card>

            {/* Record Hatch Output */}
            <Card>
              <CardHeader>
                <CardTitle>Record Hatch Output</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRecordHatch} className="space-y-4">
                  <div>
                    <Label>Breed</Label>
                    <Select value={hatchForm.breed} onValueChange={(v) => setHatchForm(prev => ({ ...prev, breed: v }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select breed" />
                      </SelectTrigger>
                      <SelectContent>
                        {breeds.map(b => (<SelectItem key={b} value={b}>{b}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Hatched Chicks</Label>
                    <Input type="number" value={hatchForm.hatched} onChange={(e) => setHatchForm(prev => ({ ...prev, hatched: e.target.value }))} placeholder="Number hatched" />
                  </div>
                  <div className="text-xs text-gray-600">
                    System will create a new batch in a brooder and compute hatch success vs eggs transferred for this breed.
                  </div>
                  <Button type="submit" className="w-full bg-green-600 hover:bg-green-700" disabled={loading}>Record Hatch</Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Active Incubations List */}
          <div className="grid gap-6">
            {incubationData.length > 0 ? incubationData.map((incubation, index) => (
              <Card key={incubation.id || index}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Thermometer className="w-5 h-5 text-orange-600" />
                      {incubation.breed} Incubation
                    </CardTitle>
                    <Badge variant={incubation.daysLeft <= 3 ? "destructive" : "secondary"}>
                      {incubation.daysLeft || 0} days remaining
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span>Eggs in incubator: {incubation.eggCount || incubation.eggs || 0}</span>
                      <span>Progress: {incubation.progress || 0}%</span>
                    </div>
                    <Progress value={incubation.progress || 0} className="h-3" />
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">Daily Check</Button>
                      <Button size="sm" variant="outline">Temperature Log</Button>
                      <Button size="sm" variant="outline">Humidity Log</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )) : (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No active incubations
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="batches" className="space-y-6">
          <div className="grid gap-4">
            {batches.map((batch) => (
              <Card key={batch.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div>
                        <h3 className="font-semibold">{batch.breed} - Batch {batch.id}</h3>
                        <p className="text-sm text-gray-600">
                          {batch.count} birds • {batch.age} days old • {facilities[batch.facility as keyof typeof facilities]}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={batch.health === 'good' ? 'default' : 'secondary'}>
                        {batch.health}
                      </Badge>
                      {batch.age >= 14 && batch.facility === 'brooder' && (
                        <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleMoveBatch(batch.id, 'juvenile')}>
                          <ArrowRight className="w-4 h-4 mr-1" />
                          Move to Juvenile
                        </Button>
                      )}
                      {batch.age >= 28 && batch.facility === 'juvenile' && (
                        <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => handleMoveBatch(batch.id, 'adult')}>
                          <ArrowRight className="w-4 h-4 mr-1" />
                          Move to Adult
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => handleRecordDeaths(batch.id)}>
                        <Trash2 className="w-4 h-4 mr-1" />
                        Record Deaths
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="processing" className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Ready for Processing</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {batches.filter(b => b.facility === 'adult' && b.age >= 42).map((batch) => (
                    <div key={batch.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">{batch.breed}</span>
                        <p className="text-sm text-gray-600">{batch.count} birds • {batch.age} days</p>
                      </div>
                      <Button 
                        size="sm" 
                        className="bg-red-600 hover:bg-red-700"
                        onClick={() => handleProcessBatch(batch.id)}
                        disabled={loading}
                      >
                        Process
                      </Button>
                    </div>
                  ))}
                  {batches.filter(b => b.facility === 'adult' && b.age >= 42).length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No batches ready for processing
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Meat Storage</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded">
                    <div>
                      <span className="font-medium">Fresh Meat Available</span>
                      <p className="text-sm text-gray-600">Ready for sale</p>
                    </div>
                    <Badge>Fresh</Badge>
                  </div>
                  <div className="text-center py-4 text-gray-500 text-sm">
                    Processed meat will appear here after processing batches
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Record Manure</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRecordManure} className="space-y-4">
                  <div>
                    <Label>Bags</Label>
                    <Input type="number" value={manureForm.bags} onChange={(e) => setManureForm(prev => ({ ...prev, bags: e.target.value }))} placeholder="Number of bags" />
                  </div>
                  <div>
                    <Label>Approx. Weight (kg) per bag (optional)</Label>
                    <Input type="number" step="0.1" value={manureForm.weightKg} onChange={(e) => setManureForm(prev => ({ ...prev, weightKg: e.target.value }))} placeholder="Weight per bag" />
                  </div>
                  <div>
                    <Label>Source</Label>
                    <Select value={manureForm.source} onValueChange={(v) => setManureForm(prev => ({ ...prev, source: v }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select source" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="brooder">Brooder</SelectItem>
                        <SelectItem value="juvenile">Juvenile Housing</SelectItem>
                        <SelectItem value="adult">Adult Housing</SelectItem>
                        <SelectItem value="layers">Layers Housing</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="text-xs text-gray-600">Manure will be added to inventory for Sales.</div>
                  <Button type="submit" className="w-full bg-amber-600 hover:bg-amber-700" disabled={loading}>Record Manure</Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}