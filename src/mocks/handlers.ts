import { http, HttpResponse } from "msw";
import type {
  MenuItem,
  OrderStatus,
  OrderItem,
  PaymentMethod,
  PaymentReceipt,
  RestaurantOrder,
  RestaurantTable,
  User,
  UserRole
} from "../shared/types/domain";

interface DemoUser extends User {
  password: string;
}

const demoUsersKey = "restaurant_demo_users";
const initialUsers: DemoUser[] = [
  { userId: "u-admin", name: "Admin Demo", email: "admin@restaurant.id", role: "ADMIN", isActive: true, isArchived: false, password: "admin123" },
  { userId: "u-waiter", name: "Andi Waiter", email: "waiter@restaurant.id", role: "WAITER", isActive: true, isArchived: false, password: "waiter123" },
  { userId: "u-chef", name: "Citra Chef", email: "chef@restaurant.id", role: "CHEF", isActive: true, isArchived: false, password: "chef1234" },
  { userId: "u-cashier", name: "Budi Kasir", email: "cashier@restaurant.id", role: "CASHIER", isActive: true, isArchived: false, password: "cashier123" }
];

interface DemoState {
  tables: RestaurantTable[];
  menuItems: MenuItem[];
  orders: RestaurantOrder[];
  receipts: PaymentReceipt[];
}

const demoStorageKey = "restaurant_demo_state";
const initialState: DemoState = {
  tables: [
    { tableId: "t-1", number: 1, capacity: 2, status: "AVAILABLE" },
    { tableId: "t-2", number: 2, capacity: 4, status: "OCCUPIED" },
    { tableId: "t-3", number: 3, capacity: 4, status: "OCCUPIED" },
    { tableId: "t-4", number: 4, capacity: 6, status: "INACTIVE" }
  ],
  menuItems: [
    { itemId: "m-1", name: "Nasi Goreng", category: "Makanan", price: 28000, isAvailable: true, isActive: true },
    { itemId: "m-2", name: "Ayam Bakar", category: "Makanan", price: 35000, isAvailable: true, isActive: true },
    { itemId: "m-3", name: "Es Teh", category: "Minuman", price: 8000, isAvailable: false, isActive: true }
  ],
  receipts: [],
  orders: [
    {
      orderId: "o-1001",
      tableId: "t-2",
      waiterId: "u-waiter",
      customerName: "Meja 2",
      orderDate: "2026-12-01T10:30:00+07:00",
      status: "IN_PROGRESS",
      totalAmount: 63000,
      items: [
        { itemId: "m-1", name: "Nasi Goreng", quantity: 1, unitPrice: 28000 },
        { itemId: "m-2", name: "Ayam Bakar", quantity: 1, unitPrice: 35000 }
      ]
    },
    {
      orderId: "o-1002",
      tableId: "t-3",
      waiterId: "u-waiter",
      customerName: "Meja 3",
      orderDate: "2026-12-01T10:45:00+07:00",
      status: "READY",
      totalAmount: 28000,
      items: [{ itemId: "m-1", name: "Nasi Goreng", quantity: 1, unitPrice: 28000 }]
    }
  ]
};

function readDemoState(): DemoState {
  const saved = localStorage.getItem(demoStorageKey);
  if (!saved) return structuredClone(initialState);
  const state = JSON.parse(saved) as Partial<DemoState>;
  return { ...state, receipts: state.receipts ?? [] } as DemoState;
}

function writeDemoState(state: DemoState): void {
  localStorage.setItem(demoStorageKey, JSON.stringify(state));
}

function readDemoUsers(): DemoUser[] {
  const saved = localStorage.getItem(demoUsersKey);
  return saved ? JSON.parse(saved) as DemoUser[] : structuredClone(initialUsers);
}

function writeDemoUsers(users: DemoUser[]): void {
  localStorage.setItem(demoUsersKey, JSON.stringify(users));
}

function publicUser(user: DemoUser): User {
  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    isArchived: user.isArchived ?? false
  };
}

function getRequestUser(request: Request): DemoUser | undefined {
  const token = request.headers.get("authorization")?.replace("Bearer mock-token-", "");
  const users = readDemoUsers();
  return token
    ? users.find((user) => (user.userId === token || user.role === token) && user.isActive && !user.isArchived)
    : undefined;
}

export const handlers = [
  http.post("/api/auth/login", async ({ request }) => {
    const body = await request.json() as { email?: string; password?: string };
    const user = readDemoUsers().find((item) =>
      item.email === body.email?.trim().toLowerCase() && item.password === body.password &&
      item.isActive && !item.isArchived
    );
    if (!user) {
      return HttpResponse.json({ message: "Invalid credentials" }, { status: 401 });
    }
    return HttpResponse.json({ token: `mock-token-${user.userId}`, user: publicUser(user) });
  }),
  http.post("/api/auth/logout", () => HttpResponse.json({ success: true })),
  http.get("/api/me", ({ request }) => {
    const user = getRequestUser(request);
    return user
      ? HttpResponse.json({ user: publicUser(user) })
      : HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
  }),
  http.get("/api/tables", ({ request }) => {
    const user = getRequestUser(request);
    if (!user || (user.role !== "ADMIN" && user.role !== "WAITER")) {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    return HttpResponse.json(readDemoState().tables);
  }),
  http.post("/api/tables", async ({ request }) => {
    const user = getRequestUser(request);
    if (!user || user.role !== "ADMIN") {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const body = await request.json() as { number?: number; capacity?: number };
    const state = readDemoState();
    if (!Number.isInteger(body.number) || !body.number || !Number.isInteger(body.capacity) || !body.capacity ||
        state.tables.some((table) => table.number === body.number)) {
      return HttpResponse.json({ message: "Invalid table data" }, { status: 400 });
    }
    const table: RestaurantTable = {
      tableId: `t-${Date.now()}`,
      number: body.number,
      capacity: body.capacity,
      status: "AVAILABLE"
    };
    state.tables.push(table);
    writeDemoState(state);
    return HttpResponse.json(table, { status: 201 });
  }),
  http.patch("/api/tables/:tableId", async ({ params, request }) => {
    const user = getRequestUser(request);
    if (!user || user.role !== "ADMIN") {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const body = await request.json() as Partial<Pick<RestaurantTable, "number" | "capacity" | "status">>;
    const state = readDemoState();
    const table = state.tables.find((item) => item.tableId === params.tableId);
    if (!table) return HttpResponse.json({ message: "Table not found" }, { status: 404 });
    if (table.status === "OCCUPIED" && body.status !== undefined && body.status !== "OCCUPIED") {
      return HttpResponse.json({ message: "Cannot change occupied table status" }, { status: 400 });
    }
    if (body.number !== undefined) table.number = body.number;
    if (body.capacity !== undefined) table.capacity = body.capacity;
    if (body.status !== undefined) table.status = body.status;
    writeDemoState(state);
    return HttpResponse.json(table);
  }),
  http.get("/api/menu-items", ({ request }) => {
    if (!getRequestUser(request)) {
      return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    return HttpResponse.json(readDemoState().menuItems.filter((item) => item.isActive));
  }),
  http.post("/api/menu-items", async ({ request }) => {
    const user = getRequestUser(request);
    if (!user || user.role !== "ADMIN") {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const body = await request.json() as {
      name?: string; category?: string; price?: number; isAvailable?: boolean;
    };
    if (!body.name?.trim() || !body.category?.trim() || typeof body.price !== "number" || body.price < 0) {
      return HttpResponse.json({ message: "Invalid menu item data" }, { status: 400 });
    }
    const item: MenuItem = {
      itemId: `m-${Date.now()}`,
      name: body.name.trim(),
      category: body.category.trim(),
      price: body.price,
      isAvailable: body.isAvailable ?? true,
      isActive: true
    };
    const state = readDemoState();
    state.menuItems.push(item);
    writeDemoState(state);
    return HttpResponse.json(item, { status: 201 });
  }),
  http.patch("/api/menu-items/:itemId/availability", async ({ params, request }) => {
    const user = getRequestUser(request);
    if (!user || (user.role !== "ADMIN" && user.role !== "CHEF")) {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const body = await request.json() as { isAvailable?: boolean };
    const state = readDemoState();
    const item = state.menuItems.find((menuItem) => menuItem.itemId === params.itemId && menuItem.isActive);
    if (!item) return HttpResponse.json({ message: "Menu item not found" }, { status: 404 });
    if (typeof body.isAvailable !== "boolean") {
      return HttpResponse.json({ message: "Invalid availability" }, { status: 400 });
    }
    item.isAvailable = body.isAvailable;
    writeDemoState(state);
    return HttpResponse.json(item);
  }),
  http.patch("/api/menu-items/:itemId", async ({ params, request }) => {
    const user = getRequestUser(request);
    if (!user || user.role !== "ADMIN") {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const body = await request.json() as Partial<Pick<MenuItem, "name" | "category" | "price" | "isAvailable" | "isActive">>;
    const state = readDemoState();
    const item = state.menuItems.find((menuItem) => menuItem.itemId === params.itemId);
    if (!item) return HttpResponse.json({ message: "Menu item not found" }, { status: 404 });
    Object.assign(item, body);
    writeDemoState(state);
    return HttpResponse.json(item);
  }),
  http.get("/api/users", ({ request }) => {
    const user = getRequestUser(request);
    if (!user || user.role !== "ADMIN") {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const url = new URL(request.url);
    const includeArchived = url.searchParams.get("includeArchived") === "true";
    return HttpResponse.json(readDemoUsers()
      .filter((staff) => includeArchived || !staff.isArchived)
      .map(publicUser));
  }),
  http.post("/api/users", async ({ request }) => {
    const user = getRequestUser(request);
    if (!user || user.role !== "ADMIN") {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const body = await request.json() as { name?: string; email?: string; password?: string; role?: UserRole };
    const users = readDemoUsers();
    const email = body.email?.trim().toLowerCase();
    if (!body.name?.trim() || !email || !body.password || body.password.length < 8 ||
        !body.role || users.some((staff) => staff.email === email)) {
      return HttpResponse.json({ message: "Invalid or duplicate staff account data" }, { status: 400 });
    }
    const newUser: DemoUser = {
      userId: `u-${Date.now()}`,
      name: body.name.trim(),
      email,
      password: body.password,
      role: body.role,
      isActive: true,
      isArchived: false
    };
    users.push(newUser);
    writeDemoUsers(users);
    return HttpResponse.json(publicUser(newUser), { status: 201 });
  }),
  http.patch("/api/users/:userId", async ({ params, request }) => {
    const actor = getRequestUser(request);
    if (!actor || actor.role !== "ADMIN") {
      return HttpResponse.json({ message: "Forbidden" }, { status: actor ? 403 : 401 });
    }
    const body = await request.json() as { isActive?: boolean; isArchived?: boolean };
    const users = readDemoUsers();
    const user = users.find((staff) => staff.userId === params.userId);
    if (!user) return HttpResponse.json({ message: "Staff account not found" }, { status: 404 });
    if (user.userId === actor.userId && (body.isActive === false || body.isArchived === true)) {
      return HttpResponse.json({ message: "You cannot deactivate or archive your own account" }, { status: 400 });
    }
    if (typeof body.isArchived === "boolean" && Object.keys(body).length === 1) {
      user.isArchived = body.isArchived;
      if (body.isArchived) user.isActive = false;
      writeDemoUsers(users);
      return HttpResponse.json(publicUser(user));
    }
    if (typeof body.isActive !== "boolean" || Object.keys(body).length !== 1) {
      return HttpResponse.json({ message: "Invalid account update" }, { status: 400 });
    }
    user.isActive = body.isActive;
    writeDemoUsers(users);
    return HttpResponse.json(publicUser(user));
  }),
  http.get("/api/orders", ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const tableId = url.searchParams.get("tableId");
    const user = getRequestUser(request);
    if (!user) return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
    const orders = readDemoState().orders.filter((order) =>
      (!status || order.status === status) && (!tableId || order.tableId === tableId) &&
      (user.role === "ADMIN" ||
        (user.role === "WAITER" && order.waiterId === user.userId) ||
        (user.role === "CHEF" && ["PENDING", "IN_PROGRESS"].includes(order.status)) ||
        (user.role === "CASHIER" && order.status === "SERVED"))
    );
    return HttpResponse.json(orders);
  }),
  http.get("/api/orders/:orderId", ({ params, request }) => {
    const user = getRequestUser(request);
    if (!user) return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
    const order = readDemoState().orders.find((item) => item.orderId === params.orderId);
    if (order && user.role === "WAITER" && order.waiterId !== user.userId) {
      return HttpResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    if (order && user.role === "CHEF" && !["PENDING", "IN_PROGRESS"].includes(order.status)) {
      return HttpResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    if (order && user.role === "CASHIER" && order.status !== "SERVED") {
      return HttpResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    return order
      ? HttpResponse.json(order)
      : HttpResponse.json({ message: "Order not found" }, { status: 404 });
  }),
  http.post("/api/orders", async ({ request }) => {
    const body = await request.json() as {
      tableId?: string;
      items?: Array<{ itemId?: string; quantity?: number }>;
    };
    const user = getRequestUser(request);
    if (!user || (user.role !== "WAITER" && user.role !== "ADMIN")) {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const state = readDemoState();
    const table = state.tables.find((item) => item.tableId === body.tableId && item.status === "AVAILABLE");
    const waiter = user;
    if (!table || !waiter || !body.items?.length) {
      return HttpResponse.json({ message: "Choose an available table and at least one menu item" }, { status: 400 });
    }

    const items: OrderItem[] = [];
    for (const requested of body.items) {
      const menuItem = state.menuItems.find((item) =>
        item.itemId === requested.itemId && item.isActive && item.isAvailable
      );
      if (!menuItem || !Number.isInteger(requested.quantity) || !requested.quantity || requested.quantity < 1) {
        return HttpResponse.json({ message: "Order contains an unavailable item or invalid quantity" }, { status: 400 });
      }
      items.push({
        itemId: menuItem.itemId,
        name: menuItem.name,
        quantity: requested.quantity,
        unitPrice: menuItem.price
      });
    }

    const order: RestaurantOrder = {
      orderId: `o-${Date.now()}`,
      tableId: table.tableId,
      waiterId: waiter.userId,
      customerName: `Meja ${table.number}`,
      orderDate: new Date().toISOString(),
      status: "PENDING",
      totalAmount: items.reduce((total, item) => total + item.quantity * item.unitPrice, 0),
      items
    };
    state.orders.unshift(order);
    table.status = "OCCUPIED";
    writeDemoState(state);
    return HttpResponse.json(order, { status: 201 });
  }),
  http.patch("/api/orders/:orderId/status", async ({ params, request }) => {
    const body = await request.json() as { status?: OrderStatus };
    const user = getRequestUser(request);
    if (!user) return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
    const state = readDemoState();
    const order = state.orders.find((item) => item.orderId === params.orderId);
    if (!order) return HttpResponse.json({ message: "Order not found" }, { status: 404 });
    if (user.role === "WAITER" && order.waiterId !== user.userId) {
      return HttpResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    if (user.role === "CHEF" && !["IN_PROGRESS", "READY"].includes(body.status ?? "")) {
      return HttpResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    if (user.role === "WAITER" && body.status !== "SERVED") {
      return HttpResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    if (!["ADMIN", "CHEF", "WAITER"].includes(user.role)) {
      return HttpResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    const transitions: Partial<Record<OrderStatus, OrderStatus>> = {
      PENDING: "IN_PROGRESS",
      IN_PROGRESS: "READY",
      READY: "SERVED"
    };
    const nextStatus = transitions[order.status];
    if (!nextStatus || nextStatus !== body.status) {
      return HttpResponse.json({ message: "Invalid order status transition" }, { status: 400 });
    }
    order.status = nextStatus;
    writeDemoState(state);
    return HttpResponse.json(order);
  }),
  http.post("/api/orders/:orderId/payment", async ({ params, request }) => {
    const body = await request.json() as { method?: PaymentMethod };
    const user = getRequestUser(request);
    if (!user || (user.role !== "CASHIER" && user.role !== "ADMIN")) {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const state = readDemoState();
    const order = state.orders.find((item) => item.orderId === params.orderId);
    const methods: PaymentMethod[] = ["CASH", "QRIS", "DEBIT", "CREDIT"];
    if (!order) return HttpResponse.json({ message: "Order not found" }, { status: 404 });
    if (order.status !== "SERVED" || !body.method || !methods.includes(body.method)) {
      return HttpResponse.json({ message: "Only served orders can be paid with a valid method" }, { status: 400 });
    }
    order.status = "PAID";
    order.paymentMethod = body.method;
    const table = state.tables.find((item) => item.tableId === order.tableId);
    if (table) table.status = "AVAILABLE";
    const receipt: PaymentReceipt = {
      receiptId: String(state.receipts.length + 1).padStart(6, "0"),
      paymentId: `${order.orderId}-payment`,
      issuedAt: new Date().toISOString(),
      paymentMethod: body.method,
      cashierName: user.name,
      order: structuredClone(order)
    };
    state.receipts.unshift(receipt);
    writeDemoState(state);
    return HttpResponse.json({ order, receipt });
  }),
  http.get("/api/reports/sales", ({ request }) => {
    const user = getRequestUser(request);
    if (!user || user.role !== "ADMIN") {
      return HttpResponse.json({ message: "Forbidden" }, { status: user ? 403 : 401 });
    }
    const paidOrders = readDemoState().orders.filter((order) => order.status === "PAID");
    const paymentMethods: Record<PaymentMethod, number> = { CASH: 0, QRIS: 0, DEBIT: 0, CREDIT: 0 };
    const bestSelling = new Map<string, number>();
    for (const order of paidOrders) {
      if (order.paymentMethod) paymentMethods[order.paymentMethod] += order.totalAmount;
      for (const item of order.items) {
        bestSelling.set(item.name, (bestSelling.get(item.name) ?? 0) + item.quantity);
      }
    }
    return HttpResponse.json({
      total: paidOrders.reduce((sum, order) => sum + order.totalAmount, 0),
      orderCount: paidOrders.length,
      paymentMethods,
      bestSelling: Array.from(bestSelling, ([name, quantity]) => ({ name, quantity }))
        .sort((left, right) => right.quantity - left.quantity)
    });
  })
];
