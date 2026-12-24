const { getDb } = require("../lib/prisma");

function toPriceNumber(value) {
  if (typeof value === "number") return value;
  if (value && typeof value.toNumber === "function") return value.toNumber();
  return Number(value);
}

async function buildCartResponse(db, userId) {
  const [cartItems, products, categories] = await Promise.all([
    db.orm.public.CartItem.where((c) => c.userId.eq(userId))
      .orderBy((c) => c.createdAt.asc())
      .all(),
    db.orm.public.Product.all(),
    db.orm.public.Category.all(),
  ]);

  const productById = new Map(products.map((p) => [p.id, p]));
  const categoryById = new Map(categories.map((cat) => [cat.id, cat]));

  const items = [];
  let totalItems = 0;
  let subtotal = 0;

  for (const cartItem of cartItems) {
    const product = productById.get(cartItem.productId);
    if (!product) continue;

    const category = categoryById.get(product.categoryId) || null;
    const unitPrice = toPriceNumber(product.price);
    const lineTotal = unitPrice * cartItem.quantity;

    totalItems += cartItem.quantity;
    subtotal += lineTotal;

    items.push({
      id: cartItem.id,
      productId: cartItem.productId,
      quantity: cartItem.quantity,
      lineTotal,
      product: {
        id: product.id,
        name: product.name,
        description: product.description,
        price: unitPrice,
        currency: "INR",
        imageUrl: product.imageUrl,
        stock: product.stock,
        lowStockThreshold: product.lowStockThreshold,
        isLowStock:
          product.stock > 0 && product.stock <= product.lowStockThreshold,
        category: category
          ? { id: category.id, name: category.name, slug: category.slug }
          : null,
      },
    });
  }

  return {
    items,
    totalItems,
    subtotal,
    currency: "INR",
  };
}

async function getCart(req, res, next) {
  try {
    const db = await getDb();
    const cart = await buildCartResponse(db, req.user.id);
    return res.status(200).json({ success: true, data: cart });
  } catch (err) {
    return next(err);
  }
}

async function addToCart(req, res, next) {
  try {
    const productId =
      typeof req.body?.productId === "string" ? req.body.productId.trim() : "";
    const rawQuantity = req.body?.quantity ?? 1;
    const quantity = Number(rawQuantity);

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required.",
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a whole number of at least 1.",
      });
    }

    const db = await getDb();

    const product = await db.orm.public.Product.where((p) =>
      p.id.eq(productId)
    ).first();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    if (product.stock <= 0) {
      return res.status(400).json({
        success: false,
        message: "This product is currently out of stock.",
      });
    }

    const existing = await db.orm.public.CartItem.where((c) =>
      c.userId.eq(req.user.id)
    )
      .where((c) => c.productId.eq(productId))
      .first();

    const nextQuantity = existing ? existing.quantity + quantity : quantity;

    if (nextQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} unit(s) of "${product.name}" are available in stock.`,
      });
    }

    if (existing) {
      await db.orm.public.CartItem.where((c) => c.id.eq(existing.id)).updateFirst({
        quantity: nextQuantity,
      });
    } else {
      await db.orm.public.CartItem.create({
        userId: req.user.id,
        productId,
        quantity: nextQuantity,
      });
    }

    const cart = await buildCartResponse(db, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Cart updated.",
      data: cart,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateCartItem(req, res, next) {
  try {
    const itemId =
      typeof req.params.itemId === "string" ? req.params.itemId.trim() : "";
    const quantity = Number(req.body?.quantity);

    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: "Cart item ID is required.",
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a whole number of at least 1.",
      });
    }

    const db = await getDb();

    const cartItem = await db.orm.public.CartItem.where((c) =>
      c.id.eq(itemId)
    )
      .where((c) => c.userId.eq(req.user.id))
      .first();

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found.",
      });
    }

    const product = await db.orm.public.Product.where((p) =>
      p.id.eq(cartItem.productId)
    ).first();

    if (!product || product.stock <= 0) {
      return res.status(400).json({
        success: false,
        message: "This product is no longer in stock.",
      });
    }

    if (quantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} unit(s) available in stock.`,
      });
    }

    await db.orm.public.CartItem.where((c) => c.id.eq(cartItem.id)).updateFirst({
      quantity,
    });

    const cart = await buildCartResponse(db, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Quantity updated.",
      data: cart,
    });
  } catch (err) {
    return next(err);
  }
}

async function removeCartItem(req, res, next) {
  try {
    const itemId =
      typeof req.params.itemId === "string" ? req.params.itemId.trim() : "";

    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: "Cart item ID is required.",
      });
    }

    const db = await getDb();

    const cartItem = await db.orm.public.CartItem.where((c) =>
      c.id.eq(itemId)
    )
      .where((c) => c.userId.eq(req.user.id))
      .first();

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found.",
      });
    }

    await db.orm.public.CartItem.where((c) => c.id.eq(cartItem.id)).deleteFirst();

    const cart = await buildCartResponse(db, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Item removed from cart.",
      data: cart,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getCart, addToCart, updateCartItem, removeCartItem };
