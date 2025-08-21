import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/middleware'
import * as kv from './kv_store.tsx'

const app = new Hono()

// Middleware
app.use('*', cors({
  origin: '*',
  allowHeaders: ['*'],
  allowMethods: ['*'],
}))
app.use('*', logger(console.log))

// Supabase client with service role key for admin operations
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
)

// Auth helper function
async function verifyAuth(request: Request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1];
  if (!accessToken) {
    return { user: null, error: 'No token provided' };
  }
  
  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  return { user, error };
}

// User registration endpoint
app.post('/make-server-b48dd6e2/signup', async (c) => {
  try {
    const { email, password, name, role } = await c.req.json()
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    })
    
    if (error) {
      console.log('Signup error:', error)
      return c.json({ error: error.message }, 400)
    }
    
    return c.json({ user: data.user })
  } catch (error) {
    console.log('Signup error:', error)
    return c.json({ error: 'Internal server error during signup' }, 500)
  }
})

// Egg collection endpoint
app.post('/make-server-b48dd6e2/egg-collection', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const { breed, count, timestamp } = await c.req.json()
    
    const collectionId = `egg_collection_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const collection = {
      id: collectionId,
      breed,
      count: parseInt(count),
      timestamp,
      userId: user.id,
      createdAt: new Date().toISOString()
    }
    
    await kv.set(collectionId, collection)
    
    // Update breed egg count
    const breedKey = `breed_eggs_${breed}`
    const currentStock = await kv.get(breedKey) || { count: 0 }
    await kv.set(breedKey, { count: currentStock.count + parseInt(count), lastUpdated: new Date().toISOString() })
    
    return c.json({ success: true, collection })
  } catch (error) {
    console.log('Egg collection error:', error)
    return c.json({ error: 'Failed to record egg collection' }, 500)
  }
})

// Get today's egg collections
app.get('/make-server-b48dd6e2/egg-collections/today', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const collections = await kv.getByPrefix('egg_collection_')
    const today = new Date().toDateString()
    
    const todayCollections = collections
      .filter(collection => new Date(collection.timestamp).toDateString() === today)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    
    return c.json({ collections: todayCollections })
  } catch (error) {
    console.log('Get collections error:', error)
    return c.json({ error: 'Failed to get egg collections' }, 500)
  }
})

// Incubation management
app.post('/make-server-b48dd6e2/incubation', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const { breed, eggCount, incubatorId } = await c.req.json()
    
    const batchId = `incubation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const incubationPeriod = breed === 'Giant Quails' ? 18 : 21
    
    const batch = {
      id: batchId,
      breed,
      eggCount: parseInt(eggCount),
      incubatorId,
      startDate: new Date().toISOString(),
      expectedHatchDate: new Date(Date.now() + incubationPeriod * 24 * 60 * 60 * 1000).toISOString(),
      status: 'incubating',
      userId: user.id
    }
    
    await kv.set(batchId, batch)
    
    // Update incubator capacity
    const incubatorKey = `incubator_${incubatorId}`
    const incubator = await kv.get(incubatorKey) || { occupiedEggs: 0, batches: [] }
    const maxCapacity = breed === 'Giant Quails' ? 12000 : 4000
    
    if (incubator.occupiedEggs + parseInt(eggCount) > maxCapacity) {
      return c.json({ error: 'Incubator capacity exceeded' }, 400)
    }
    
    incubator.occupiedEggs += parseInt(eggCount)
    incubator.batches.push(batchId)
    await kv.set(incubatorKey, incubator)
    
    return c.json({ success: true, batch })
  } catch (error) {
    console.log('Incubation error:', error)
    return c.json({ error: 'Failed to start incubation' }, 500)
  }
})

// Get active incubations
app.get('/make-server-b48dd6e2/incubations', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const incubations = await kv.getByPrefix('incubation_')
    const activeIncubations = incubations
      .filter(batch => batch.status === 'incubating')
      .map(batch => {
        const now = new Date()
        const hatchDate = new Date(batch.expectedHatchDate)
        const daysLeft = Math.ceil((hatchDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        const totalDays = batch.breed === 'Giant Quails' ? 18 : 21
        const progress = Math.max(0, Math.min(100, ((totalDays - daysLeft) / totalDays) * 100))
        
        return {
          ...batch,
          daysLeft: Math.max(0, daysLeft),
          progress: Math.round(progress)
        }
      })
    
    return c.json({ incubations: activeIncubations })
  } catch (error) {
    console.log('Get incubations error:', error)
    return c.json({ error: 'Failed to get incubations' }, 500)
  }
})

// Batch management
app.post('/make-server-b48dd6e2/batch', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const { breed, count, facility, parentBatchId } = await c.req.json()
    
    const batchId = `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const batch = {
      id: batchId,
      breed,
      count: parseInt(count),
      facility,
      parentBatchId,
      hatchDate: new Date().toISOString(),
      age: 0,
      status: 'active',
      health: 'good',
      deaths: 0,
      userId: user.id
    }
    
    await kv.set(batchId, batch)
    
    return c.json({ success: true, batch })
  } catch (error) {
    console.log('Batch creation error:', error)
    return c.json({ error: 'Failed to create batch' }, 500)
  }
})

// Get active batches
app.get('/make-server-b48dd6e2/batches', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const batches = await kv.getByPrefix('batch_')
    const activeBatches = batches
      .filter(batch => batch.status === 'active')
      .map(batch => {
        const now = new Date()
        const hatchDate = new Date(batch.hatchDate)
        const age = Math.floor((now.getTime() - hatchDate.getTime()) / (1000 * 60 * 60 * 24))
        
        return {
          ...batch,
          age
        }
      })
      .sort((a, b) => a.age - b.age)
    
    return c.json({ batches: activeBatches })
  } catch (error) {
    console.log('Get batches error:', error)
    return c.json({ error: 'Failed to get batches' }, 500)
  }
})

// Move batch to different facility
app.put('/make-server-b48dd6e2/batch/:batchId/move', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const batchId = c.req.param('batchId')
    const { newFacility } = await c.req.json()
    
    const batch = await kv.get(batchId)
    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404)
    }
    
    batch.facility = newFacility
    batch.lastMoved = new Date().toISOString()
    
    await kv.set(batchId, batch)
    
    return c.json({ success: true, batch })
  } catch (error) {
    console.log('Batch move error:', error)
    return c.json({ error: 'Failed to move batch' }, 500)
  }
})

// Record deaths
app.post('/make-server-b48dd6e2/batch/:batchId/deaths', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const batchId = c.req.param('batchId')
    const { deathCount, cause } = await c.req.json()
    
    const batch = await kv.get(batchId)
    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404)
    }
    
    batch.count -= parseInt(deathCount)
    batch.deaths += parseInt(deathCount)
    batch.lastDeathRecord = {
      count: parseInt(deathCount),
      cause,
      timestamp: new Date().toISOString()
    }
    
    await kv.set(batchId, batch)
    
    return c.json({ success: true, batch })
  } catch (error) {
    console.log('Death recording error:', error)
    return c.json({ error: 'Failed to record deaths' }, 500)
  }
})

// Inventory for sales
app.get('/make-server-b48dd6e2/inventory', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const inventory = []
    
    // Get eggs from breed counts
    const breedEggs = await kv.getByPrefix('breed_eggs_')
    for (const breedData of breedEggs) {
      const breed = breedData.key.replace('breed_eggs_', '')
      if (breedData.count > 0) {
        inventory.push({
          product: 'Eggs',
          breed,
          available: breedData.count,
          price: 0.5,
          unit: 'each'
        })
      }
    }
    
    // Get birds from batches
    const batches = await kv.getByPrefix('batch_')
    for (const batch of batches.filter(b => b.status === 'active')) {
      const age = Math.floor((new Date().getTime() - new Date(batch.hatchDate).getTime()) / (1000 * 60 * 60 * 24))
      
      let product = 'Day-old Chicks'
      let price = 2.5
      
      if (age >= 14 && age < 28) {
        product = 'Juvenile Birds'
        price = 8.0
      } else if (age >= 28) {
        product = 'Adult Birds'
        price = 15.0
      }
      
      inventory.push({
        product,
        breed: batch.breed,
        available: batch.count,
        price,
        unit: 'each',
        batchId: batch.id,
        age
      })
    }
    
    // Get processed meat
    const meat = await kv.getByPrefix('processed_meat_')
    for (const meatData of meat) {
      inventory.push({
        product: 'Processed Meat',
        breed: meatData.breed,
        available: meatData.weight,
        price: 12.0,
        unit: 'kg'
      })
    }
    
    return c.json({ inventory })
  } catch (error) {
    console.log('Inventory error:', error)
    return c.json({ error: 'Failed to get inventory' }, 500)
  }
})

// Create order
app.post('/make-server-b48dd6e2/orders', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const { customer, product, breed, quantity, price } = await c.req.json()
    
    const orderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const order = {
      id: orderId,
      customer,
      product,
      breed,
      quantity: parseInt(quantity),
      price: parseFloat(price),
      value: parseInt(quantity) * parseFloat(price),
      status: 'pending',
      createdAt: new Date().toISOString(),
      userId: user.id
    }
    
    await kv.set(orderId, order)
    
    return c.json({ success: true, order })
  } catch (error) {
    console.log('Order creation error:', error)
    return c.json({ error: 'Failed to create order' }, 500)
  }
})

// Get orders
app.get('/make-server-b48dd6e2/orders', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const orders = await kv.getByPrefix('order_')
    const sortedOrders = orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    
    return c.json({ orders: sortedOrders })
  } catch (error) {
    console.log('Get orders error:', error)
    return c.json({ error: 'Failed to get orders' }, 500)
  }
})

// Update order status
app.put('/make-server-b48dd6e2/orders/:orderId', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const orderId = c.req.param('orderId')
    const { status } = await c.req.json()
    
    const order = await kv.get(orderId)
    if (!order) {
      return c.json({ error: 'Order not found' }, 404)
    }
    
    order.status = status
    order.updatedAt = new Date().toISOString()
    
    await kv.set(orderId, order)
    
    return c.json({ success: true, order })
  } catch (error) {
    console.log('Update order error:', error)
    return c.json({ error: 'Failed to update order' }, 500)
  }
})

// Delete order
app.delete('/make-server-b48dd6e2/orders/:orderId', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const orderId = c.req.param('orderId')
    
    const order = await kv.get(orderId)
    if (!order) {
      return c.json({ error: 'Order not found' }, 404)
    }
    
    await kv.del(orderId)
    
    return c.json({ success: true })
  } catch (error) {
    console.log('Delete order error:', error)
    return c.json({ error: 'Failed to delete order' }, 500)
  }
})

// Process livestock endpoint
app.post('/make-server-b48dd6e2/batch/:batchId/process', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const batchId = c.req.param('batchId')
    const { processedWeight } = await c.req.json()
    
    const batch = await kv.get(batchId)
    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404)
    }
    
    // Create processed meat record
    const meatId = `processed_meat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const processedMeat = {
      id: meatId,
      batchId,
      breed: batch.breed,
      weight: parseFloat(processedWeight),
      processedDate: new Date().toISOString(),
      userId: user.id
    }
    
    await kv.set(meatId, processedMeat)
    
    // Update batch status
    batch.status = 'processed'
    batch.processedAt = new Date().toISOString()
    batch.processedWeight = parseFloat(processedWeight)
    
    await kv.set(batchId, batch)
    
    return c.json({ success: true, processedMeat, batch })
  } catch (error) {
    console.log('Process livestock error:', error)
    return c.json({ error: 'Failed to process livestock' }, 500)
  }
})

// Analytics endpoint
app.get('/make-server-b48dd6e2/analytics', async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const orders = await kv.getByPrefix('order_')
    const batches = await kv.getByPrefix('batch_')
    
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekStart = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    
    const analytics = {
      revenue: {
        today: orders.filter(o => new Date(o.createdAt) >= today).reduce((sum, o) => sum + o.value, 0),
        week: orders.filter(o => new Date(o.createdAt) >= weekStart).reduce((sum, o) => sum + o.value, 0),
        month: orders.filter(o => new Date(o.createdAt) >= monthStart).reduce((sum, o) => sum + o.value, 0)
      },
      activeBatches: batches.filter(b => b.status === 'active').length,
      totalMortality: batches.reduce((sum, b) => sum + (b.deaths || 0), 0),
      totalBirds: batches.filter(b => b.status === 'active').reduce((sum, b) => sum + b.count, 0)
    }
    
    return c.json({ analytics })
  } catch (error) {
    console.log('Analytics error:', error)
    return c.json({ error: 'Failed to get analytics' }, 500)
  }
})

// Health check
app.get('/make-server-b48dd6e2/health', (c) => {
  return c.json({ status: 'healthy', timestamp: new Date().toISOString() })
})

// Initialize default users and dummy data
app.post('/make-server-b48dd6e2/init-demo-data', async (c) => {
  try {
    console.log('Starting demo data initialization...')
    
    // Create default users
    const defaultUsers = [
      {
        email: 'worker@fagafarm.com',
        password: 'FarmWorker123!',
        name: 'John Doe',
        role: 'farm-worker'
      },
      {
        email: 'sales@fagafarm.com',
        password: 'SalesPerson123!',
        name: 'Jane Smith',
        role: 'sales'
      },
      {
        email: 'manager@fagafarm.com',
        password: 'Manager123!',
        name: 'Robert Johnson',
        role: 'manager'
      }
    ]

    // Create users
    for (const user of defaultUsers) {
      try {
        const { data, error } = await supabase.auth.admin.createUser({
          email: user.email,
          password: user.password,
          user_metadata: { name: user.name, role: user.role },
          email_confirm: true
        })
        
        if (!error) {
          console.log(`Created user: ${user.email}`)
        } else {
          console.log(`User ${user.email} might already exist:`, error.message)
        }
      } catch (error) {
        console.log(`Error creating user ${user.email}:`, error)
      }
    }

    // Create dummy data
    const breeds = ['Giant Quails', 'Mikolongwe', 'Sasso', 'Kuroilers', 'Koekoek', 'Light Sussex']
    
    // 1. Egg collections (last 7 days)
    const eggCollections = []
    for (let i = 0; i < 20; i++) {
      const daysAgo = Math.floor(Math.random() * 7)
      const timestamp = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
      const breed = breeds[Math.floor(Math.random() * breeds.length)]
      const count = Math.floor(Math.random() * 150) + 50
      
      const collectionId = `egg_collection_${Date.now()}_${i}`
      const collection = {
        id: collectionId,
        breed,
        count,
        timestamp: timestamp.toISOString(),
        userId: 'demo-worker',
        createdAt: timestamp.toISOString()
      }
      
      await kv.set(collectionId, collection)
      eggCollections.push(collection)
      
      // Update breed egg counts
      const breedKey = `breed_eggs_${breed}`
      const currentStock = await kv.get(breedKey) || { count: 0 }
      await kv.set(breedKey, { 
        count: currentStock.count + count, 
        lastUpdated: timestamp.toISOString() 
      })
    }

    // 2. Active incubations
    for (let i = 0; i < 5; i++) {
      const breed = breeds[Math.floor(Math.random() * breeds.length)]
      const eggCount = Math.floor(Math.random() * 500) + 200
      const incubatorId = `INC-${String(i + 1).padStart(2, '0')}`
      const startDate = new Date(Date.now() - Math.floor(Math.random() * 18) * 24 * 60 * 60 * 1000)
      const incubationPeriod = breed === 'Giant Quails' ? 18 : 21
      
      const batchId = `incubation_${Date.now()}_${i}`
      const batch = {
        id: batchId,
        breed,
        eggCount,
        incubatorId,
        startDate: startDate.toISOString(),
        expectedHatchDate: new Date(startDate.getTime() + incubationPeriod * 24 * 60 * 60 * 1000).toISOString(),
        status: 'incubating',
        userId: 'demo-worker'
      }
      
      await kv.set(batchId, batch)
      
      // Update incubator
      const incubatorKey = `incubator_${incubatorId}`
      const incubator = await kv.get(incubatorKey) || { occupiedEggs: 0, batches: [] }
      incubator.occupiedEggs += eggCount
      incubator.batches.push(batchId)
      await kv.set(incubatorKey, incubator)
    }

    // 3. Active batches at different lifecycle stages
    const facilities = ['brooder', 'juvenile', 'adult', 'layers']
    for (let i = 0; i < 15; i++) {
      const breed = breeds[Math.floor(Math.random() * breeds.length)]
      const age = Math.floor(Math.random() * 90) + 1
      let facility = 'brooder'
      if (age >= 28) facility = 'adult'
      else if (age >= 14) facility = 'juvenile'
      if (breed.includes('Layer') || Math.random() < 0.3) facility = 'layers'
      
      const hatchDate = new Date(Date.now() - age * 24 * 60 * 60 * 1000)
      const initialCount = Math.floor(Math.random() * 200) + 50
      const deaths = Math.floor(Math.random() * (initialCount * 0.1))
      
      const batchId = `batch_${Date.now()}_${i}`
      const batch = {
        id: batchId,
        breed,
        count: initialCount - deaths,
        facility,
        parentBatchId: Math.random() < 0.5 ? `incubation_parent_${i}` : null,
        hatchDate: hatchDate.toISOString(),
        age,
        status: 'active',
        health: deaths > initialCount * 0.05 ? 'poor' : 'good',
        deaths,
        userId: 'demo-worker'
      }
      
      await kv.set(batchId, batch)
    }

    // 4. Some processed meat records
    for (let i = 0; i < 5; i++) {
      const breed = breeds[Math.floor(Math.random() * breeds.length)]
      const weight = (Math.random() * 100 + 50).toFixed(1)
      const processedDate = new Date(Date.now() - Math.floor(Math.random() * 7) * 24 * 60 * 60 * 1000)
      
      const meatId = `processed_meat_${Date.now()}_${i}`
      const processedMeat = {
        id: meatId,
        batchId: `batch_processed_${i}`,
        breed,
        weight: parseFloat(weight),
        processedDate: processedDate.toISOString(),
        userId: 'demo-worker'
      }
      
      await kv.set(meatId, processedMeat)
    }

    // 5. Customer orders
    const customers = [
      'Green Valley Restaurant',
      'Fresh Market Ltd', 
      'John Farmer',
      'City Butchery',
      'Mountain View Deli',
      'Sunny Farm Cooperative'
    ]
    
    const products = ['Eggs', 'Day-old Chicks', 'Juvenile Birds', 'Adult Birds', 'Processed Meat']
    const statuses = ['pending', 'confirmed', 'delivered', 'cancelled']
    
    for (let i = 0; i < 25; i++) {
      const customer = customers[Math.floor(Math.random() * customers.length)]
      const product = products[Math.floor(Math.random() * products.length)]
      const breed = breeds[Math.floor(Math.random() * breeds.length)]
      const quantity = Math.floor(Math.random() * 100) + 10
      const price = (Math.random() * 20 + 5).toFixed(2)
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      const createdAt = new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000)
      
      const orderId = `order_${Date.now()}_${i}`
      const order = {
        id: orderId,
        customer,
        product,
        breed,
        quantity,
        price: parseFloat(price),
        value: quantity * parseFloat(price),
        status,
        createdAt: createdAt.toISOString(),
        userId: 'demo-sales'
      }
      
      await kv.set(orderId, order)
    }

    console.log('Demo data initialization completed successfully')
    
    return c.json({ 
      success: true,
      message: 'Demo data initialized successfully',
      defaultUsers: [
        { email: 'worker@fagafarm.com', password: 'FarmWorker123!', role: 'Farm Worker' },
        { email: 'sales@fagafarm.com', password: 'SalesPerson123!', role: 'Sales Personnel' },
        { email: 'manager@fagafarm.com', password: 'Manager123!', role: 'Farm Manager' }
      ]
    })
  } catch (error) {
    console.log('Demo data initialization error:', error)
    return c.json({ error: 'Failed to initialize demo data', details: error.message }, 500)
  }
})

serve(app.fetch)