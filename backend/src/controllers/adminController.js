const { getDb } = require("../lib/prisma");

const ALLOWED_ORDER_STATUSES = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

function toPriceNumber(value) {
  if (typeof value === "number") return value;
  if (value && typeof value.toNumber === "function") return value.toNumber();
  return Number(value);
}

function formatAdminOrder(order, items, productById, userById) {
  const customer = userById ? userById.get(order.userId) : null;

  return {
    id: order.id,
    userId: order.userId,
    customer: customer
      ? {
          id: customer.id,
          name: customer.name,
          email: customer.email,
        }
      : null,
    totalAmount: toPriceNumber(order.totalAmount),
    currency: "INR",
    status: order.status,
    paymentMethod: order.paymentMethod,
    shippingName: order.shippingName,
    shippingPhone: order.shippingPhone,
    shippingAddress: order.shippingAddress,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: items.map((item) => {
      const product = productById.get(item.productId) || null;
      const unitPrice = toPriceNumber(item.unitPrice);
      return {
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
        product: product
          ? {
              id: product.id,
              name: product.name,
              imageUrl: product.imageUrl,
            }
          : null,
      };
    }),
  };
}

async function getAdminStats(req, res, next) {
  try {
    const db = await getDb();

    const [products, orders, orderItems, users, categories] = await Promise.all([
      db.orm.public.Product.all(),
      db.orm.public.Order.orderBy((o) => o.createdAt.desc()).all(),
      db.orm.public.OrderItem.all(),
      db.orm.public.User.all(),
      db.orm.public.Category.all(),
    ]);

    const productById = new Map(products.map((p) => [p.id, p]));
    const userById = new Map(users.map((u) => [u.id, u]));
    const categoryById = new Map(categories.map((c) => [c.id, c]));

    const itemsByOrderId = new Map();
    for (const item of orderItems) {
      if (!itemsByOrderId.has(item.orderId)) {
        itemsByOrderId.set(item.orderId, []);
      }
      itemsByOrderId.get(item.orderId).push(item);
    }

    const lowStockProducts = products
      .filter((p) => p.stock <= p.lowStockThreshold)
      .sort((a, b) => a.stock - b.stock)
      .map((p) => {
        const category = categoryById.get(p.categoryId) || null;
        return {
          id: p.id,
          name: p.name,
          stock: p.stock,
          lowStockThreshold: p.lowStockThreshold,
          isOutOfStock: p.stock === 0,
          price: toPriceNumber(p.price),
          category: category
            ? { id: category.id, name: category.name, slug: category.slug }
            : null,
        };
      });

    const totalRevenue = orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((sum, o) => sum + toPriceNumber(o.totalAmount), 0);

    const recentOrders = orders.slice(0, 5).map((order) =>
      formatAdminOrder(
        order,
        itemsByOrderId.get(order.id) || [],
        productById,
        userById
      )
    );

    return res.status(200).json({
      success: true,
      data: {
        totalProducts: products.length,
        totalOrders: orders.length,
        totalRevenue,
        lowStockCount: lowStockProducts.length,
        lowStockProducts: lowStockProducts.slice(0, 8),
        recentOrders,
        currency: "INR",
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getAdminOrders(req, res, next) {
  try {
    const statusFilter =
      typeof req.query.status === "string"
        ? req.query.status.trim().toUpperCase()
        : "";

    if (statusFilter && !ALLOWED_ORDER_STATUSES.includes(statusFilter)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status filter. Allowed values: ${ALLOWED_ORDER_STATUSES.join(", ")}.`,
      });
    }

    const db = await getDb();

    const [orders, orderItems, products, users] = await Promise.all([
      db.orm.public.Order.orderBy((o) => o.createdAt.desc()).all(),
      db.orm.public.OrderItem.all(),
      db.orm.public.Product.all(),
      db.orm.public.User.all(),
    ]);

    const filteredOrders = statusFilter
      ? orders.filter((o) => o.status === statusFilter)
      : orders;

    const productById = new Map(products.map((p) => [p.id, p]));
    const userById = new Map(users.map((u) => [u.id, u]));

    const itemsByOrderId = new Map();
    for (const item of orderItems) {
      if (!itemsByOrderId.has(item.orderId)) {
        itemsByOrderId.set(item.orderId, []);
      }
      itemsByOrderId.get(item.orderId).push(item);
    }

    const formatted = filteredOrders.map((order) =>
      formatAdminOrder(
        order,
        itemsByOrderId.get(order.id) || [],
        productById,
        userById
      )
    );

    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const orderId =
      typeof req.params.id === "string" ? req.params.id.trim() : "";
    const status =
      typeof req.body?.status === "string"
        ? req.body.status.trim().toUpperCase()
        : "";

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required.",
      });
    }

    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid order status. Allowed values: ${ALLOWED_ORDER_STATUSES.join(", ")}.`,
      });
    }

    const db = await getDb();

    const existing = await db.orm.public.Order.where((o) =>
      o.id.eq(orderId)
    ).first();

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    await db.orm.public.Order.where((o) => o.id.eq(orderId)).updateFirst({
      status,
      updatedAt: new Date(),
    });

    const [updatedOrder, items, products, user] = await Promise.all([
      db.orm.public.Order.where((o) => o.id.eq(orderId)).first(),
      db.orm.public.OrderItem.where((i) => i.orderId.eq(orderId)).all(),
      db.orm.public.Product.all(),
      db.orm.public.User.where((u) => u.id.eq(existing.userId)).first(),
    ]);

    const productById = new Map(products.map((p) => [p.id, p]));
    const userById = user ? new Map([[user.id, user]]) : new Map();

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${status}.`,
      data: formatAdminOrder(updatedOrder, items, productById, userById),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  ALLOWED_ORDER_STATUSES,
  getAdminStats,
  getAdminOrders,
  updateOrderStatus,
};
