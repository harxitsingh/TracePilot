/**
 * TracePilot Phase 1 — Centralized Mock Data
 * -----------------------------------------
 * All sample metrics, endpoints, errors, database queries, deployments,
 * and server health stats live here so UI components remain clean and
 * easy to connect to a real Express + MongoDB backend in Phase 2.
 *
 * Default demo project: ShopAPI (a sample commerce & services API)
 */

export const initialProjects = [
  {
    id: 'shopapi',
    name: 'ShopAPI',
    environment: 'Production',
    runtime: 'Node.js 20.11 · Express 4.19',
    region: 'ap-south-1',
    baseUrl: 'https://api.shopapi.demo',
    description: 'Sample commerce API handling auth, catalog, orders, payments, and reviews.',
    status: 'healthy',
    requests24h: 128450,
    avgLatency: 142,
    errorRate: 1.4,
    createdAt: '2026-09-14',
  },
  {
    id: 'cartpulse',
    name: 'CartPulse API',
    environment: 'Staging',
    runtime: 'Node.js 20.9 · Express 4.18',
    region: 'us-east-1',
    baseUrl: 'https://staging-api.cartpulse.demo',
    description: 'E-commerce cart, inventory reservation, and checkout webhook microservice.',
    status: 'degraded',
    requests24h: 46210,
    avgLatency: 218,
    errorRate: 2.8,
    createdAt: '2026-10-02',
  },
  {
    id: 'notesync',
    name: 'NoteSync Core',
    environment: 'Development',
    runtime: 'Node.js 22.2 · Express 5.0',
    region: 'eu-central-1',
    baseUrl: 'http://localhost:4000',
    description: 'Collaborative note syncing API used for local testing and benchmark runs.',
    status: 'healthy',
    requests24h: 11840,
    avgLatency: 68,
    errorRate: 0.3,
    createdAt: '2026-11-19',
  },
];

// Realistic ShopAPI sample endpoints
export const initialEndpoints = [
  {
    id: 'ep-1',
    method: 'GET',
    path: '/api/services',
    requests: 28420,
    avgLatency: 94,
    p95Latency: 186,
    p99Latency: 264,
    errorRate: 0.4,
    status: 'healthy',
    lastCalled: '2s ago',
    throughput: 312,
  },
  {
    id: 'ep-2',
    method: 'POST',
    path: '/api/auth/login',
    requests: 19340,
    avgLatency: 120,
    p95Latency: 245,
    p99Latency: 340,
    errorRate: 2.6,
    status: 'healthy',
    lastCalled: '4s ago',
    throughput: 184,
  },
  {
    id: 'ep-3',
    method: 'GET',
    path: '/api/users/profile',
    requests: 24110,
    avgLatency: 62,
    p95Latency: 118,
    p99Latency: 165,
    errorRate: 0.2,
    status: 'healthy',
    lastCalled: '1s ago',
    throughput: 260,
  },
  {
    id: 'ep-4',
    method: 'POST',
    path: '/api/orders',
    requests: 11250,
    avgLatency: 284,
    p95Latency: 540,
    p99Latency: 780,
    errorRate: 2.1,
    status: 'warning',
    lastCalled: '9s ago',
    throughput: 96,
  },
  {
    id: 'ep-5',
    method: 'GET',
    path: '/api/orders/:id',
    requests: 15870,
    avgLatency: 148,
    p95Latency: 290,
    p99Latency: 410,
    errorRate: 0.9,
    status: 'healthy',
    lastCalled: '3s ago',
    throughput: 144,
  },
  {
    id: 'ep-6',
    method: 'POST',
    path: '/api/payments',
    requests: 6420,
    avgLatency: 412,
    p95Latency: 790,
    p99Latency: 1120,
    errorRate: 4.8,
    status: 'critical',
    lastCalled: '14s ago',
    throughput: 54,
  },
  {
    id: 'ep-7',
    method: 'GET',
    path: '/api/freelancers',
    requests: 14680,
    avgLatency: 176,
    p95Latency: 342,
    p99Latency: 495,
    errorRate: 0.6,
    status: 'healthy',
    lastCalled: '5s ago',
    throughput: 138,
  },
  {
    id: 'ep-8',
    method: 'POST',
    path: '/api/reviews',
    requests: 3190,
    avgLatency: 134,
    p95Latency: 256,
    p99Latency: 348,
    errorRate: 1.1,
    status: 'healthy',
    lastCalled: '21s ago',
    throughput: 29,
  },
  {
    id: 'ep-9',
    method: 'GET',
    path: '/api/messages',
    requests: 5170,
    avgLatency: 108,
    p95Latency: 214,
    p99Latency: 302,
    errorRate: 0.5,
    status: 'healthy',
    lastCalled: '6s ago',
    throughput: 62,
  },
];

// Generate time-series data based on the selected time range and project
export function getMetricsByRange(range = '24h', projectId = 'shopapi') {
  const projectMultiplier =
    projectId === 'cartpulse' ? 0.36 : projectId === 'notesync' ? 0.11 : 1;
  const latencyShift =
    projectId === 'cartpulse' ? 58 : projectId === 'notesync' ? -52 : 0;

  const configs = {
    '1h': {
      labels: ['00m', '05m', '10m', '15m', '20m', '25m', '30m', '35m', '40m', '45m', '50m', '55m'],
      reqBase: 480,
      latBase: 134,
      errBase: 1.2,
      kpis: {
        totalRequests: Math.round(5840 * projectMultiplier),
        totalRequestsDelta: '+6.4%',
        avgLatency: Math.max(38, 134 + latencyShift),
        avgLatencyDelta: '-4.2%',
        errorRate: projectId === 'cartpulse' ? 2.4 : projectId === 'notesync' ? 0.3 : 1.18,
        errorRateDelta: '-0.2%',
        p95Latency: Math.max(76, 268 + latencyShift),
        p95LatencyDelta: '+3.1%',
      },
    },
    '24h': {
      labels: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'],
      reqBase: 10200,
      latBase: 142,
      errBase: 1.4,
      kpis: {
        totalRequests: Math.round(128450 * projectMultiplier),
        totalRequestsDelta: '+12.8%',
        avgLatency: Math.max(42, 142 + latencyShift),
        avgLatencyDelta: '-8.4%',
        errorRate: projectId === 'cartpulse' ? 2.8 : projectId === 'notesync' ? 0.3 : 1.42,
        errorRateDelta: '-0.3%',
        p95Latency: Math.max(88, 294 + latencyShift),
        p95LatencyDelta: '+4.6%',
      },
    },
    '7d': {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      reqBase: 118000,
      latBase: 149,
      errBase: 1.5,
      kpis: {
        totalRequests: Math.round(862400 * projectMultiplier),
        totalRequestsDelta: '+18.2%',
        avgLatency: Math.max(46, 149 + latencyShift),
        avgLatencyDelta: '-3.1%',
        errorRate: projectId === 'cartpulse' ? 2.9 : projectId === 'notesync' ? 0.4 : 1.51,
        errorRateDelta: '+0.1%',
        p95Latency: Math.max(92, 318 + latencyShift),
        p95LatencyDelta: '+6.2%',
      },
    },
    '30d': {
      labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
      reqBase: 890000,
      latBase: 154,
      errBase: 1.6,
      kpis: {
        totalRequests: Math.round(3580200 * projectMultiplier),
        totalRequestsDelta: '+24.5%',
        avgLatency: Math.max(48, 154 + latencyShift),
        avgLatencyDelta: '-11.2%',
        errorRate: projectId === 'cartpulse' ? 3.1 : projectId === 'notesync' ? 0.4 : 1.62,
        errorRateDelta: '-0.5%',
        p95Latency: Math.max(96, 336 + latencyShift),
        p95LatencyDelta: '-2.8%',
      },
    },
  };

  const chosen = configs[range] || configs['24h'];

  // Deterministic wave multipliers so charts look natural and don't jump randomly
  const requestPattern = [0.72, 0.58, 0.52, 0.68, 0.94, 1.18, 1.28, 1.22, 1.15, 1.32, 1.06, 0.88];
  const latencyPattern = [0.88, 0.82, 0.78, 0.91, 1.08, 1.22, 1.34, 1.18, 1.06, 1.26, 0.98, 0.92];
  const errorPattern = [0.8, 0.6, 0.5, 0.9, 1.1, 1.6, 2.3, 1.5, 1.2, 1.4, 0.9, 0.8];

  const requestVolume = chosen.labels.map((label, i) => ({
    time: label,
    requests: Math.round(chosen.reqBase * projectMultiplier * requestPattern[i % requestPattern.length]),
    errors: Math.round(chosen.reqBase * projectMultiplier * requestPattern[i % requestPattern.length] * (chosen.errBase / 100) * errorPattern[i % errorPattern.length]),
  }));

  const responseTime = chosen.labels.map((label, i) => {
    const avg = Math.max(28, Math.round(chosen.latBase * latencyPattern[i % latencyPattern.length] + latencyShift));
    return {
      time: label,
      avg,
      p95: Math.round(avg * 1.92),
      p99: Math.round(avg * 2.68),
    };
  });

  const errorRateSeries = chosen.labels.map((label, i) => ({
    time: label,
    rate: Number((chosen.errBase * errorPattern[i % errorPattern.length]).toFixed(2)),
  }));

  const statusDistribution = [
    { name: '2xx Success', value: projectId === 'cartpulse' ? 84 : 91, color: '#22C55E' },
    { name: '3xx Redirect', value: 3, color: '#22D3EE' },
    { name: '4xx Client', value: projectId === 'cartpulse' ? 9 : 4.5, color: '#F59E0B' },
    { name: '5xx Server', value: projectId === 'cartpulse' ? 4 : 1.5, color: '#EF4444' },
  ];

  return {
    kpis: chosen.kpis,
    requestVolume,
    responseTime,
    errorRateSeries,
    statusDistribution,
  };
}

export const initialErrors = [
  {
    id: 'err-101',
    type: 'PaymentTimeoutError',
    message: 'Gateway request to POST /v1/charges timed out after 3000ms',
    endpoint: 'POST /api/payments',
    statusCode: 504,
    occurrences: 142,
    affectedUsers: 68,
    firstSeen: '2 days ago',
    lastSeen: '3 mins ago',
    status: 'unresolved',
    stackTrace: `PaymentTimeoutError: Gateway request timed out after 3000ms
    at chargeCard (src/services/paymentService.js:84:15)
    at processPayment (src/controllers/paymentController.js:41:24)
    at Layer.handle [as handle_request] (node_modules/express/lib/router/layer.js:95:5)`,
  },
  {
    id: 'err-102',
    type: 'MongoNetworkError',
    message: 'Pool cleared due to connection reset during order creation transaction',
    endpoint: 'POST /api/orders',
    statusCode: 500,
    occurrences: 54,
    affectedUsers: 39,
    firstSeen: '6 hours ago',
    lastSeen: '11 mins ago',
    status: 'unresolved',
    stackTrace: `MongoNetworkError: connection 14 to cluster0.mongodb.net:27017 closed
    at Connection.onMessage (node_modules/mongodb/lib/cmap/connection.js:230:30)
    at Order.create (src/controllers/orderController.js:72:19)`,
  },
  {
    id: 'err-103',
    type: 'TokenExpiredError',
    message: 'jwt expired — refresh token missing from Authorization header',
    endpoint: 'POST /api/auth/login',
    statusCode: 401,
    occurrences: 318,
    affectedUsers: 192,
    firstSeen: '4 days ago',
    lastSeen: '1 min ago',
    status: 'unresolved',
    stackTrace: `TokenExpiredError: jwt expired
    at verify (node_modules/jsonwebtoken/verify.js:190:21)
    at authMiddleware (src/middleware/auth.js:22:18)`,
  },
  {
    id: 'err-104',
    type: 'ValidationError',
    message: 'Order validation failed: deliveryDate must be in the future',
    endpoint: 'POST /api/orders',
    statusCode: 400,
    occurrences: 27,
    affectedUsers: 19,
    firstSeen: '1 day ago',
    lastSeen: '42 mins ago',
    status: 'resolved',
    stackTrace: `ValidationError: Order validation failed: deliveryDate must be in the future
    at Document.invalidate (node_modules/mongoose/lib/document.js:3188:32)
    at createOrder (src/controllers/orderController.js:53:14)`,
  },
  {
    id: 'err-105',
    type: 'TypeError',
    message: "Cannot read properties of null (reading 'rating') while aggregating reviews",
    endpoint: 'POST /api/reviews',
    statusCode: 500,
    occurrences: 16,
    affectedUsers: 12,
    firstSeen: '3 days ago',
    lastSeen: '2 hours ago',
    status: 'unresolved',
    stackTrace: `TypeError: Cannot read properties of null (reading 'rating')
    at updateSellerScore (src/services/reviewService.js:47:31)
    at createReview (src/controllers/reviewController.js:29:11)`,
  },
  {
    id: 'err-106',
    type: 'CastError',
    message: 'Cast to ObjectId failed for value "ord_invalid" at path "_id"',
    endpoint: 'GET /api/orders/:id',
    statusCode: 400,
    occurrences: 84,
    affectedUsers: 33,
    firstSeen: '5 days ago',
    lastSeen: '28 mins ago',
    status: 'resolved',
    stackTrace: `CastError: Cast to ObjectId failed for value "ord_invalid"
    at model.Query.exec (node_modules/mongoose/lib/query.js:4421:21)
    at getOrderById (src/controllers/orderController.js:18:23)`,
  },
];

export const mongoQueries = [
  {
    id: 'q-1',
    collection: 'orders',
    operation: 'aggregate',
    filter: '{ status: "active", createdAt: { $gte: ISODate(...) } }',
    avgDuration: 342,
    maxDuration: 920,
    callsPerMin: 84,
    indexUsed: 'COLLSCAN',
    status: 'slow',
  },
  {
    id: 'q-2',
    collection: 'services',
    operation: 'find',
    filter: '{ category: "web-dev", isActive: true }',
    avgDuration: 18,
    maxDuration: 64,
    callsPerMin: 420,
    indexUsed: 'category_1_isActive_1',
    status: 'optimal',
  },
  {
    id: 'q-3',
    collection: 'payments',
    operation: 'findOneAndUpdate',
    filter: '{ orderId: ObjectId("..."), status: "pending" }',
    avgDuration: 214,
    maxDuration: 640,
    callsPerMin: 52,
    indexUsed: 'orderId_1',
    status: 'warning',
  },
  {
    id: 'q-4',
    collection: 'freelancers',
    operation: 'find',
    filter: '{ skills: { $in: ["react", "node"] } }',
    avgDuration: 158,
    maxDuration: 410,
    callsPerMin: 126,
    indexUsed: 'COLLSCAN',
    status: 'slow',
  },
  {
    id: 'q-5',
    collection: 'users',
    operation: 'findOne',
    filter: '{ email: "dev@shopapi.demo" }',
    avgDuration: 6,
    maxDuration: 22,
    callsPerMin: 290,
    indexUsed: 'email_1',
    status: 'optimal',
  },
  {
    id: 'q-6',
    collection: 'messages',
    operation: 'find',
    filter: '{ threadId: ObjectId("...") }',
    avgDuration: 14,
    maxDuration: 48,
    callsPerMin: 175,
    indexUsed: 'threadId_1_createdAt_-1',
    status: 'optimal',
  },
];

export const collectionsData = [
  { name: 'services', avgMs: 18, queries: 42000, sizeMb: 124 },
  { name: 'users', avgMs: 8, queries: 36500, sizeMb: 68 },
  { name: 'orders', avgMs: 196, queries: 28400, sizeMb: 342 },
  { name: 'freelancers', avgMs: 118, queries: 21800, sizeMb: 156 },
  { name: 'payments', avgMs: 164, queries: 11400, sizeMb: 92 },
  { name: 'messages', avgMs: 14, queries: 19200, sizeMb: 284 },
  { name: 'reviews', avgMs: 26, queries: 8900, sizeMb: 44 },
];

export const serverHealthData = {
  uptime: '18d 14h 32m',
  nodeVersion: 'v20.11.1',
  cpuCurrent: 42,
  memoryUsedGb: 2.8,
  memoryTotalGb: 4.0,
  eventLoopDelayMs: 14.6,
  activeConnections: 184,
  requestsPerSec: 38.4,
  timeline: [
    { time: '12:00', cpu: 28, memory: 58, eventLoop: 8.2 },
    { time: '12:10', cpu: 34, memory: 61, eventLoop: 9.5 },
    { time: '12:20', cpu: 46, memory: 66, eventLoop: 14.8 },
    { time: '12:30', cpu: 62, memory: 72, eventLoop: 24.2 },
    { time: '12:40', cpu: 54, memory: 70, eventLoop: 18.4 },
    { time: '12:50', cpu: 48, memory: 69, eventLoop: 15.1 },
    { time: '13:00', cpu: 42, memory: 70, eventLoop: 14.6 },
  ],
};

// Deployment comparison versions (unique resume-standout feature)
export const deploymentVersions = [
  {
    id: 'v1.0',
    label: 'Version 1.0',
    deployedAt: 'Dec 08, 2026',
    commit: 'a4f92c1',
    author: 'Harshit Singh',
    summary: 'Initial Express API baseline with basic Mongoose queries.',
    metrics: {
      'POST /api/auth/login': 120,
      'GET /api/services': 200,
      'POST /api/orders': 150,
      'GET /api/orders/:id': 135,
      'POST /api/payments': 390,
      'GET /api/freelancers': 180,
      'GET /api/users/profile': 72,
      'POST /api/reviews': 140,
      'GET /api/messages': 115,
    },
    errorRate: 1.8,
    p95: 310,
  },
  {
    id: 'v1.5',
    label: 'Version 1.5',
    deployedAt: 'Dec 14, 2026',
    commit: 'c81b04e',
    author: 'Harshit Singh',
    summary: 'Added Redis-free in-memory caching for profile and services.',
    metrics: {
      'POST /api/auth/login': 98,
      'GET /api/services': 145,
      'POST /api/orders': 162,
      'GET /api/orders/:id': 128,
      'POST /api/payments': 375,
      'GET /api/freelancers': 164,
      'GET /api/users/profile': 58,
      'POST /api/reviews': 132,
      'GET /api/messages': 102,
    },
    errorRate: 1.5,
    p95: 282,
  },
  {
    id: 'v2.0',
    label: 'Version 2.0',
    deployedAt: 'Dec 20, 2026',
    commit: 'f27e68d',
    author: 'Harshit Singh',
    summary: 'Switched auth hashing pool size; introduced unindexed search filter.',
    metrics: {
      'POST /api/auth/login': 80,
      'GET /api/services': 600,
      'POST /api/orders': 145,
      'GET /api/orders/:id': 118,
      'POST /api/payments': 412,
      'GET /api/freelancers': 176,
      'GET /api/users/profile': 62,
      'POST /api/reviews': 134,
      'GET /api/messages': 108,
    },
    errorRate: 1.4,
    p95: 294,
  },
];

export const initialAlerts = [
  {
    id: 'alt-1',
    name: 'High Payment Latency',
    metric: 'Avg Response Time',
    endpoint: 'POST /api/payments',
    condition: '>',
    threshold: 350,
    unit: 'ms',
    channel: 'Email & Slack',
    enabled: true,
    lastTriggered: '14 mins ago',
  },
  {
    id: 'alt-2',
    name: 'Error Spike Monitor',
    metric: 'Error Rate',
    endpoint: 'All Endpoints',
    condition: '>',
    threshold: 3,
    unit: '%',
    channel: 'Email',
    enabled: true,
    lastTriggered: '2 days ago',
  },
  {
    id: 'alt-3',
    name: 'Event Loop Lag Alert',
    metric: 'Event Loop Delay',
    endpoint: 'Server Health',
    condition: '>',
    threshold: 40,
    unit: 'ms',
    channel: 'Webhook',
    enabled: false,
    lastTriggered: 'Never',
  },
  {
    id: 'alt-4',
    name: 'Auth Login Failure Surge',
    metric: 'Error Count',
    endpoint: 'POST /api/auth/login',
    condition: '>',
    threshold: 50,
    unit: 'err/hr',
    channel: 'Slack',
    enabled: true,
    lastTriggered: '6 hours ago',
  },
];

export const initialApiKeys = [
  {
    id: 'key-1',
    name: 'ShopAPI Production Server',
    project: 'ShopAPI',
    key: 'tp_live_demo_8f4c9a2e1b7d6034c912a8e5',
    createdAt: '2026-10-12',
    lastUsed: '2 mins ago',
    status: 'active',
  },
  {
    id: 'key-2',
    name: 'Local Development CLI',
    project: 'ShopAPI',
    key: 'tp_test_demo_3d71f9c28a40e5b6192f7c4a',
    createdAt: '2026-11-04',
    lastUsed: '1 hour ago',
    status: 'active',
  },
  {
    id: 'key-3',
    name: 'Old Staging Key',
    project: 'CartPulse API',
    key: 'tp_test_demo_9a10b3e7f42c6d8015a7e29b',
    createdAt: '2026-09-20',
    lastUsed: '18 days ago',
    status: 'revoked',
  },
];

const sampleRoutes = [
  { method: 'GET', path: '/api/services', baseMs: 94 },
  { method: 'POST', path: '/api/auth/login', baseMs: 120 },
  { method: 'GET', path: '/api/users/profile', baseMs: 62 },
  { method: 'POST', path: '/api/orders', baseMs: 284 },
  { method: 'GET', path: '/api/orders/:id', baseMs: 148 },
  { method: 'POST', path: '/api/payments', baseMs: 412 },
  { method: 'GET', path: '/api/freelancers', baseMs: 176 },
  { method: 'POST', path: '/api/reviews', baseMs: 134 },
  { method: 'GET', path: '/api/messages', baseMs: 108 },
];

const userAgents = [
  'Mozilla/5.0 Chrome/131.0',
  'PostmanRuntime/7.42.0',
  'Mozilla/5.0 Safari/18.1',
  'node-fetch/3.3.2',
  'ShopAPI-Mobile/2.4 iOS',
];

let requestCounter = 8420;

// Helper used by LiveRequests page to create one simulated API request
export function createSimulatedRequest(customTimestamp) {
  requestCounter += 1;
  const route = sampleRoutes[Math.floor(Math.random() * sampleRoutes.length)];
  const roll = Math.random();

  // Weighted realistic HTTP status distribution
  let statusCode = 200;
  if (route.method === 'POST' && roll < 0.55) statusCode = 201;
  if (roll > 0.96) statusCode = 500;
  else if (roll > 0.93) statusCode = 504;
  else if (roll > 0.89) statusCode = 404;
  else if (roll > 0.85) statusCode = 401;
  else if (roll > 0.82) statusCode = 304;

  const jitter = 0.6 + Math.random() * 0.95;
  const spike = statusCode >= 500 ? 1.8 : 1;
  const responseTime = Math.round(route.baseMs * jitter * spike);

  const now = customTimestamp || new Date();
  const timestamp = now.toTimeString().slice(0, 8);
  const resolvedPath =
    route.path === '/api/orders/:id'
      ? `/api/orders/ord_${Math.floor(1000 + Math.random() * 9000)}`
      : route.path;

  return {
    id: `req_${requestCounter}`,
    timestamp,
    method: route.method,
    endpoint: resolvedPath,
    statusCode,
    responseTime,
    ip: `103.21.${Math.floor(10 + Math.random() * 200)}.${Math.floor(10 + Math.random() * 240)}`,
    userAgent: userAgents[Math.floor(Math.random() * userAgents.length)],
    region: 'ap-south-1',
    dbTime: Math.round(responseTime * (0.28 + Math.random() * 0.35)),
    payloadSize: `${(0.4 + Math.random() * 14.2).toFixed(1)} KB`,
    queryCount: Math.floor(1 + Math.random() * 5),
    isNew: true,
  };
}

export function generateInitialLiveRequests(count = 32) {
  const list = [];
  const now = Date.now();
  for (let i = 0; i < count; i += 1) {
    const req = createSimulatedRequest(new Date(now - i * 3200));
    req.isNew = false;
    list.push(req);
  }
  return list;
}

export const sdkCodeSnippet = `const express = require('express');
const mongoose = require('mongoose');
// Local package: npm install ../TracePilot/sdk
const tracepilot = require('@tracepilot/express');

const app = express();
app.use(express.json());

const monitor = tracepilot({
  apiKey: process.env.TRACEPILOT_API_KEY,
  endpoint: process.env.TRACEPILOT_ENDPOINT || 'http://localhost:5000/api/ingest/events',
  environment: process.env.NODE_ENV || 'development',
  version: '1.0.0',
  captureStack: false,
});

// Register Mongoose metadata hooks BEFORE compiling models
monitor.monitorMongoose(mongoose);
app.use(monitor);

app.get('/api/items', async (req, res) => {
  const items = await Item.find();
  res.json({ data: items });
});

app.use(monitor.captureError);
app.listen(5001, () => console.log('Server running on port 5001'));`;

export const faqItems = [
  {
    question: 'Is this connected to a real backend right now?',
    answer:
      'Yes. Authentication, project management, hashed API keys, telemetry ingestion, Socket.IO real-time streaming, error grouping, server health, Mongoose operation monitoring, alerts, and deployment comparison are all powered by Node.js, Express.js, and MongoDB Atlas. The @tracepilot/express SDK lives locally in sdk/ and is not published to npm.',
  },
  {
    question: 'How does TracePilot collect metrics from Express.js?',
    answer:
      'Install the local Express middleware package (npm install ../TracePilot/sdk). On each incoming request, it records HTTP method, normalized route, status code, and monotonic hrtime duration via res.on("finish") and sends batches asynchronously to /api/ingest/events.',
  },
  {
    question: 'Why did you keep the tech stack simple?',
    answer:
      'TracePilot is built with standard React (useState, useEffect, useContext), Express, Mongoose, Tailwind CSS, React Router, Axios, Recharts, and Lucide icons. Avoiding heavy frameworks keeps the codebase clean, readable, and easy to explain during technical interviews.',
  },
  {
    question: 'How does deployment performance comparison work?',
    answer:
      'In Demo Mode, TracePilot groups average latency per endpoint by release version. Comparing two versions (for example Version 1.0 vs Version 2.0) immediately highlights faster endpoints in green and regressions in red.',
  },
  {
    question: 'Are passwords or JWT tokens stored in the browser?',
    answer:
      'No. Passwords are hashed on the backend with bcryptjs, and JWT tokens are stored inside HTTP-only cookies that JavaScript cannot read—never in localStorage.',
  },
];
