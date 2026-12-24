const { getDb } = require("../lib/prisma");

function toPriceNumber(value) {
  if (typeof value === "number") return value;
  if (value && typeof value.toNumber === "function") return value.toNumber();
  return Number(value);
}

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function formatOrder(order, items, productById) {
  return {
    id: order.id,
    userId: order.userId,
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

async function createOrder(req, res, next) {
  try {
    const shippingName =
      typeof req.body?.shippingName === "string"
        ? req.body.shippingName.trim()
        : "";
    const shippingPhone =
      typeof req.body?.shippingPhone === "string"
        ? req.body.shippingPhone.trim()
        : "";
    const shippingAddress =
      typeof req.body?.shippingAddress === "string"
        ? req.body.shippingAddress.trim()
        : "";

    if (shippingName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Please enter the recipient's full name.",
      });
    }

    if (!/^[0-9+\-\s]{7,20}$/.test(shippingPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number.",
      });
    }

    if (shippingAddress.length < 10) {
      return res.status(400).json({
        success: false,
        message: "Please enter a complete delivery address (at least 10 characters).",
      });
    }

    const { BigNumber } = await import("@prisma/orm-postgres/runtime");
    const db = await getDb();

    // Run everything inside a single database transaction so stock and orders stay consistent
    const createdOrderData = await db.transaction(async (tx) => {
      const cartItems = await tx.orm.public.CartItem.where((c) =>
        c.userId.eq(req.user.id)
      ).all();

      if (cartItems.length === 0) {
        throw createHttpError(400, "Your cart is empty.");
      }

      const productById = new Map();
      let calculatedTotal = 0;

      // Validate stock & calculate authoritative prices strictly on the backend
      for (const cartItem of cartItems) {
        const product = await tx.orm.public.Product.where((p) =>
          p.id.eq(cartItem.productId)
        ).first();

        if (!product) {
          throw createHttpError(
            400,
            "One of the products in your cart is no longer available."
          );
        }

        if (product.stock < cartItem.quantity) {
          throw createHttpError(
            400,
            `Insufficient stock for "${product.name}". Only ${product.stock} left.`
          );
        }

        const unitPrice = toPriceNumber(product.price);
        calculatedTotal += unitPrice * cartItem.quantity;
        productById.set(product.id, product);
      }

      // Create the Order (always COD_DEMO and PENDING on creation)
      const order = await tx.orm.public.Order.create({
        userId: req.user.id,
        totalAmount: new BigNumber(calculatedTotal.toFixed(2)),
        status: "PENDING",
        paymentMethod: "COD_DEMO",
        shippingName,
        shippingPhone,
        shippingAddress,
      });

      const createdItems = [];

      // Create OrderItems and reduce Product stock
      for (const cartItem of cartItems) {
        const product = productById.get(cartItem.productId);
        const unitPrice = toPriceNumber(product.price);

        const orderItem = await tx.orm.public.OrderItem.create({
          orderId: order.id,
          productId: product.id,
          quantity: cartItem.quantity,
          unitPrice: new BigNumber(unitPrice.toFixed(2)),
        });
        createdItems.push(orderItem);

        await tx.orm.public.Product.where((p) => p.id.eq(product.id)).updateFirst({
          stock: product.stock - cartItem.quantity,
        });
      }

      // Clear purchased cart items for this user
      await tx.orm.public.CartItem.where((c) =>
        c.userId.eq(req.user.id)
      ).deleteAll();

      return formatOrder(order, createdItems, productById);
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully (Cash on Delivery Demo).",
      data: createdOrderData,
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message,
      });
    }
    return next(err);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const db = await getDb();

    const [orders, allOrderItems, products] = await Promise.all([
      db.orm.public.Order.where((o) => o.userId.eq(req.user.id))
        .orderBy((o) => o.createdAt.desc())
        .all(),
      db.orm.public.OrderItem.all(),
      db.orm.public.Product.all(),
    ]);

    const productById = new Map(products.map((p) => [p.id, p]));
    const itemsByOrderId = new Map();

    for (const item of allOrderItems) {
      if (!itemsByOrderId.has(item.orderId)) {
        itemsByOrderId.set(item.orderId, []);
      }
      itemsByOrderId.get(item.orderId).push(item);
    }

    const formatted = orders.map((order) =>
      formatOrder(order, itemsByOrderId.get(order.id) || [], productById)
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

async function getOrderById(req, res, next) {
  try {
    const orderId =
      typeof req.params.id === "string" ? req.params.id.trim() : "";

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required.",
      });
    }

    const db = await getDb();
    const order = await db.orm.public.Order.where((o) =>
      o.id.eq(orderId)
    ).first();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    // Prevent customers from accessing another customer's order
    if (order.userId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to view this order.",
      });
    }

    const [items, products] = await Promise.all([
      db.orm.public.OrderItem.where((i) => i.orderId.eq(order.id)).all(),
      db.orm.public.Product.all(),
    ]);

    const productById = new Map(products.map((p) => [p.id, p]));

    return res.status(200).json({
      success: true,
      data: formatOrder(order, items, productById),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createOrder, getMyOrders, getOrderById };
