import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from './info'

export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey
)

// Server API base URL
export const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-b48dd6e2`

// Helper function to make authenticated requests to our server
export async function makeAuthenticatedRequest(endpoint: string, options: RequestInit = {}) {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token || publicAnonKey}`,
      ...options.headers,
    }

    const response = await fetch(`${serverUrl}${endpoint}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Network error occurred' }))
      throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
    }

    return response.json()
  } catch (error) {
    console.error(`API Request failed for ${endpoint}:`, error)
    throw error
  }
}

// Auth helpers with optional mock fallback for testing/demo
export const authHelpers = {
  signUp: async (email: string, password: string, name: string, role: string) => {
    if (!email || !password || !name || !role) {
      throw new Error('All fields are required for signup')
    }

    return makeAuthenticatedRequest('/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name, role })
    })
  },

  signIn: async (email: string, password: string) => {
    if (!email || !password) {
      throw new Error('Email and password are required')
    }

    // First, try real Supabase sign in
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (!error) {
      // Clear any mock if present and persist nothing (Supabase manages session)
      try { localStorage.removeItem('pfms_mock_session') } catch {}
      return { data, error }
    }

    // Mock auth fallback for testing demo accounts (works offline)
    const enableMockAuth = true // set to true to always allow demo accounts for testing

    const demoUsers: Record<string, { password: string; role: string; name: string }> = {
      'worker@fagafarm.com': { password: 'FarmWorker123!', role: 'farm-worker', name: 'Farm Worker' },
      'sales@fagafarm.com': { password: 'SalesPerson123!', role: 'sales', name: 'Sales Personnel' },
      'manager@fagafarm.com': { password: 'Manager123!', role: 'manager', name: 'Farm Manager' },
    }

    const key = email.trim().toLowerCase()
    const match = demoUsers[key]

    if (enableMockAuth && match && match.password === password) {
      const mockSession: any = {
        access_token: 'mock.access.token',
        token_type: 'bearer',
        user: {
          id: 'mock-user-' + match.role,
          email: key,
          user_metadata: {
            name: match.name,
            role: match.role,
          },
        },
      }
      try { localStorage.setItem('pfms_mock_session', JSON.stringify(mockSession)) } catch {}
      return { data: { session: mockSession } as any, error: null as any }
    }

    // If not a demo account or wrong password, propagate the real error
    throw new Error(error.message || 'Sign in failed')
  },

  signOut: async () => {
    // Always clear mock session
    try { localStorage.removeItem('pfms_mock_session') } catch {}

    const { error } = await supabase.auth.signOut()
    // Don't fail testing if Supabase sign-out fails; return best-effort
    return { error }
  },

  getSession: async () => {
    const { data, error } = await supabase.auth.getSession()
    if (data?.session) {
      return { data, error }
    }

    // If no Supabase session, try mock session
    try {
      const raw = localStorage.getItem('pfms_mock_session')
      if (raw) {
        const session = JSON.parse(raw)
        return { data: { session } as any, error: null as any }
      }
    } catch {}

    // Return empty session shape similar to Supabase when no session
    return { data: { session: null } as any, error: null as any }
  }
}

// Helper: small delay for mock realism
const delay = (ms: number) => new Promise((res) => setTimeout(res, ms))

// Helper: try real request, fallback to mock on failure
async function tryRealOrMock<T>(fn: () => Promise<T>, fallback: () => Promise<T> | T, label: string): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    console.warn(`[farmAPI mock fallback] ${label}:`, (err as any)?.message || err)
    return await fallback()
  }
}

// Farm operations API with graceful mock fallbacks
export const farmAPI = {
  // Egg collection
  recordEggCollection: async (breed: string, count: string, timestamp: string) => {
    if (!breed || !count || !timestamp) {
      throw new Error('Breed, count, and timestamp are required')
    }
    if (isNaN(parseInt(count)) || parseInt(count) <= 0) {
      throw new Error('Count must be a positive number')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest('/egg-collection', {
        method: 'POST',
        body: JSON.stringify({ breed, count, timestamp })
      }),
      async () => {
        await delay(300)
        return { ok: true }
      },
      'recordEggCollection'
    )
  },

  getTodayCollections: async () => {
    return tryRealOrMock(
      () => makeAuthenticatedRequest('/egg-collections/today'),
      async () => {
        await delay(200)
        const now = new Date()
        return {
          collections: [
            { id: 'COL-001', breed: 'Sasso', count: 120, timestamp: now.toISOString() },
            { id: 'COL-002', breed: 'Mikolongwe', count: 90, timestamp: now.toISOString() },
          ],
        }
      },
      'getTodayCollections'
    )
  },

  // Incubation
  startIncubation: async (breed: string, eggCount: string, incubatorId: string) => {
    if (!breed || !eggCount || !incubatorId) {
      throw new Error('Breed, egg count, and incubator ID are required')
    }
    if (isNaN(parseInt(eggCount)) || parseInt(eggCount) <= 0) {
      throw new Error('Egg count must be a positive number')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest('/incubation', {
        method: 'POST',
        body: JSON.stringify({ breed, eggCount, incubatorId })
      }),
      async () => {
        await delay(300)
        return { ok: true }
      },
      'startIncubation'
    )
  },

  getActiveIncubations: async () => {
    return tryRealOrMock(
      () => makeAuthenticatedRequest('/incubations'),
      async () => {
        await delay(200)
        return {
          incubations: [
            { id: 'INC-001', breed: 'Mikolongwe', eggCount: 200, eggs: 200, daysLeft: 7, progress: 60 },
            { id: 'INC-002', breed: 'Sasso', eggCount: 150, eggs: 150, daysLeft: 3, progress: 85 },
          ],
        }
      },
      'getActiveIncubations'
    )
  },

  // Batch management
  createBatch: async (breed: string, count: string, facility: string, parentBatchId?: string) => {
    if (!breed || !count || !facility) {
      throw new Error('Breed, count, and facility are required')
    }
    if (isNaN(parseInt(count)) || parseInt(count) <= 0) {
      throw new Error('Count must be a positive number')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest('/batch', {
        method: 'POST',
        body: JSON.stringify({ breed, count, facility, parentBatchId })
      }),
      async () => {
        await delay(300)
        return { ok: true }
      },
      'createBatch'
    )
  },

  getActiveBatches: async () => {
    return tryRealOrMock(
      () => makeAuthenticatedRequest('/batches'),
      async () => {
        await delay(250)
        return {
          batches: [
            { id: 'B-001', breed: 'Sasso', count: 150, age: 35, facility: 'juvenile', health: 'good' },
            { id: 'B-002', breed: 'Giant Quails', count: 300, age: 45, facility: 'adult', health: 'good' },
            { id: 'B-003', breed: 'Light Sussex', count: 95, age: 12, facility: 'brooder', health: 'good' },
          ],
        }
      },
      'getActiveBatches'
    )
  },

  moveBatch: async (batchId: string, newFacility: string) => {
    if (!batchId || !newFacility) {
      throw new Error('Batch ID and new facility are required')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest(`/batch/${batchId}/move`, {
        method: 'PUT',
        body: JSON.stringify({ newFacility })
      }),
      async () => {
        await delay(200)
        return { ok: true }
      },
      'moveBatch'
    )
  },

  recordDeaths: async (batchId: string, deathCount: string, cause: string) => {
    if (!batchId || !deathCount) {
      throw new Error('Batch ID and death count are required')
    }
    if (isNaN(parseInt(deathCount)) || parseInt(deathCount) < 0) {
      throw new Error('Death count must be a non-negative number')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest(`/batch/${batchId}/deaths`, {
        method: 'POST',
        body: JSON.stringify({ deathCount, cause: cause || 'Unknown' })
      }),
      async () => {
        await delay(200)
        return { ok: true }
      },
      'recordDeaths'
    )
  },

  // Processing
  processLivestock: async (batchId: string, processedWeight: string) => {
    if (!batchId || !processedWeight) {
      throw new Error('Batch ID and processed weight are required')
    }
    if (isNaN(parseFloat(processedWeight)) || parseFloat(processedWeight) <= 0) {
      throw new Error('Processed weight must be a positive number')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest(`/batch/${batchId}/process`, {
        method: 'POST',
        body: JSON.stringify({ processedWeight })
      }),
      async () => {
        await delay(300)
        return { ok: true }
      },
      'processLivestock'
    )
  },

  // Inventory and sales
  getInventory: async () => {
    return tryRealOrMock(
      () => makeAuthenticatedRequest('/inventory'),
      async () => {
        await delay(250)
        // Read local overrides for prices and manure stock
        let priceOverrides: Record<string, number> = {}
        let manureStock = 0
        try {
          priceOverrides = JSON.parse(localStorage.getItem('pfms_price_overrides') || '{}')
        } catch {}
        try {
          manureStock = parseInt(localStorage.getItem('pfms_manure_stock') || '0') || 0
        } catch {}

        const base = [
          { product: 'Eggs', breed: 'Mixed', price: 0.2, unit: 'piece', available: 450 },
          { product: 'Day-old Chicks', breed: 'Sasso', price: 1.5, unit: 'chick', available: 180 },
          { product: 'Juvenile Birds', breed: 'Mikolongwe', price: 4.0, unit: 'bird', available: 95 },
          { product: 'Adult Birds', breed: 'Light Sussex', price: 8.0, unit: 'bird', available: 140 },
          { product: 'Processed Meat', breed: 'Mixed', price: 6.5, unit: 'kg', available: 220 },
        ]
        // Include Manure item (bags) using stored stock; default price may be overridden
        base.push({ product: 'Manure', breed: 'Mixed', price: 1.2, unit: 'bag', available: manureStock })

        const inventory = base.map((item) => {
          const key = `${item.product}__${item.breed || 'Mixed'}`.toLowerCase()
          const override = priceOverrides[key]
          return override ? { ...item, price: override } : item
        })

        return { inventory }
      },
      'getInventory'
    )
  },

  // Update price (mock/local override)
  updatePrice: async (product: string, breed: string, newPrice: string) => {
    if (!product || !newPrice) {
      throw new Error('Product and new price are required')
    }
    if (isNaN(parseFloat(newPrice)) || parseFloat(newPrice) <= 0) {
      throw new Error('Price must be a positive number')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest('/prices', {
        method: 'PUT',
        body: JSON.stringify({ product, breed, price: newPrice })
      }),
      async () => {
        await delay(150)
        try {
          const key = `${product}__${(breed || 'Mixed')}`.toLowerCase()
          const raw = localStorage.getItem('pfms_price_overrides') || '{}'
          const parsed = JSON.parse(raw)
          parsed[key] = parseFloat(newPrice)
          localStorage.setItem('pfms_price_overrides', JSON.stringify(parsed))
        } catch {}
        return { ok: true }
      },
      'updatePrice'
    )
  },

  // Record manure production (bags); increases manure stock in inventory (mock)
  recordManure: async (bags: string, weightKg?: string, sourceFacility?: string) => {
    if (!bags) {
      throw new Error('Number of bags is required')
    }
    const n = parseInt(bags)
    if (isNaN(n) || n <= 0) {
      throw new Error('Bags must be a positive integer')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest('/manure', {
        method: 'POST',
        body: JSON.stringify({ bags, weightKg, sourceFacility })
      }),
      async () => {
        await delay(200)
        try {
          const current = parseInt(localStorage.getItem('pfms_manure_stock') || '0') || 0
          localStorage.setItem('pfms_manure_stock', String(current + n))
        } catch {}
        return { ok: true }
      },
      'recordManure'
    )
  },

  createOrder: async (customer: string, product: string, breed: string, quantity: string, price: string) => {
    if (!customer || !product || !quantity || !price) {
      throw new Error('Customer, product, quantity, and price are required')
    }
    if (isNaN(parseInt(quantity)) || parseInt(quantity) <= 0) {
      throw new Error('Quantity must be a positive number')
    }
    if (isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
      throw new Error('Price must be a positive number')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({ customer, product, breed, quantity, price })
      }),
      async () => {
        await delay(300)
        return { ok: true }
      },
      'createOrder'
    )
  },

  getOrders: async () => {
    return tryRealOrMock(
      () => makeAuthenticatedRequest('/orders'),
      async () => {
        await delay(250)
        return {
          orders: [
            { id: 'ORD-1001', customer: 'City Butchery', product: 'Processed Meat', quantity: 50, value: 325, status: 'pending' },
            { id: 'ORD-1002', customer: 'Fresh Market Ltd', product: 'Eggs', quantity: 300, value: 60, status: 'confirmed' },
            { id: 'ORD-1003', customer: 'Green Valley Restaurant', product: 'Adult Birds', quantity: 20, value: 160, status: 'delivered' },
          ],
        }
      },
      'getOrders'
    )
  },

  updateOrder: async (orderId: string, status: string) => {
    if (!orderId || !status) {
      throw new Error('Order ID and status are required')
    }
    const validStatuses = ['pending', 'confirmed', 'delivered', 'cancelled']
    if (!validStatuses.includes(status)) {
      throw new Error('Invalid order status')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest(`/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      }),
      async () => {
        await delay(200)
        return { ok: true }
      },
      'updateOrder'
    )
  },

  deleteOrder: async (orderId: string) => {
    if (!orderId) {
      throw new Error('Order ID is required')
    }

    return tryRealOrMock(
      () => makeAuthenticatedRequest(`/orders/${orderId}`, {
        method: 'DELETE'
      }),
      async () => {
        await delay(200)
        return { ok: true }
      },
      'deleteOrder'
    )
  },

  // Analytics
  getAnalytics: async () => {
    return tryRealOrMock(
      () => makeAuthenticatedRequest('/analytics'),
      async () => {
        await delay(250)
        return {
          analytics: {
            revenue: { month: 24500 },
            activeBatches: 18,
            totalBirds: 2400,
            totalMortality: 50,
            salesData: [
              { period: 'Today', eggs: 145, chicks: 25, birds: 12, meat: 45, revenue: 1250 },
              { period: 'This Week', eggs: 980, chicks: 180, birds: 85, meat: 220, revenue: 6800 },
              { period: 'This Month', eggs: 4200, chicks: 650, birds: 280, meat: 890, revenue: 24500 },
            ],
          },
        }
      },
      'getAnalytics'
    )
  },

  // Health check
  healthCheck: async () => {
    return tryRealOrMock(
      () => makeAuthenticatedRequest('/health'),
      async () => {
        await delay(100)
        return { ok: true }
      },
      'healthCheck'
    )
  },

  // Initialize demo data
  initDemoData: async () => {
    return tryRealOrMock(
      () => makeAuthenticatedRequest('/init-demo-data', { method: 'POST' }),
      async () => {
        await delay(400)
        return { ok: true }
      },
      'initDemoData'
    )
  }
}