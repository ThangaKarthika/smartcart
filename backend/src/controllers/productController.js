const { getDb } = require("../lib/prisma");

function toPriceNumber(value) {
  if (typeof value === "number") return value;
  if (value && typeof value.toNumber === "function") return value.toNumber();
  return Number(value);
}

function formatProduct(product, category) {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: toPriceNumber(product.price),
    currency: "INR",
    imageUrl: product.imageUrl,
    stock: product.stock,
    lowStockThreshold: product.lowStockThreshold,
    isLowStock: product.stock > 0 && product.stock <= product.lowStockThreshold,
    specs: product.specs,
    categoryId: product.categoryId,
    category: category
      ? { id: category.id, name: category.name, slug: category.slug }
      : null,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

async function getProducts(req, res, next) {
  try {
    const db = await getDb();

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().toLowerCase()
        : "";
    const categorySlug =
      typeof req.query.category === "string"
        ? req.query.category.trim().toLowerCase()
        : "";

    const [products, categories] = await Promise.all([
      db.orm.public.Product.orderBy((p) => p.createdAt.desc()).all(),
      db.orm.public.Category.all(),
    ]);

    const categoryById = new Map(categories.map((cat) => [cat.id, cat]));

    let formatted = products.map((product) =>
      formatProduct(product, categoryById.get(product.categoryId) || null)
    );

    if (categorySlug && categorySlug !== "all") {
      formatted = formatted.filter(
        (p) => p.category && p.category.slug.toLowerCase() === categorySlug
      );
    }

    if (search) {
      formatted = formatted.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search) ||
          (p.category && p.category.name.toLowerCase().includes(search))
      );
    }

    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted,
    });
  } catch (err) {
    return next(err);
  }
}

async function getProductById(req, res, next) {
  try {
    const id = typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required.",
      });
    }

    const db = await getDb();
    const product = await db.orm.public.Product.where((p) =>
      p.id.eq(id)
    ).first();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const category = await db.orm.public.Category.where((c) =>
      c.id.eq(product.categoryId)
    ).first();

    return res.status(200).json({
      success: true,
      data: formatProduct(product, category || null),
    });
  } catch (err) {
    return next(err);
  }
}

function validateImageUrl(rawUrl) {
  if (rawUrl === undefined || rawUrl === null || rawUrl === "") {
    return { valid: true, value: null };
  }
  if (typeof rawUrl !== "string") {
    return { valid: false, message: "Image URL must be a string." };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true, value: null };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { valid: true, value: parsed.toString() };
    }
    return {
      valid: false,
      message: "Image URL must start with http:// or https://.",
    };
  } catch {
    return { valid: false, message: "Please provide a valid image URL." };
  }
}

function validateSpecs(rawSpecs) {
  if (rawSpecs === undefined || rawSpecs === null || rawSpecs === "") {
    return { valid: true, value: null };
  }
  if (typeof rawSpecs !== "object" || Array.isArray(rawSpecs)) {
    return {
      valid: false,
      message: "Specs must be a JSON object of key-value pairs.",
    };
  }
  return { valid: true, value: rawSpecs };
}

async function createProduct(req, res, next) {
  try {
    const name =
      typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const description =
      typeof req.body?.description === "string"
        ? req.body.description.trim()
        : "";
    const categoryId =
      typeof req.body?.categoryId === "string"
        ? req.body.categoryId.trim()
        : "";
    const price = Number(req.body?.price);
    const stock = Number(req.body?.stock);
    const lowStockThreshold =
      req.body?.lowStockThreshold === undefined ||
      req.body?.lowStockThreshold === ""
        ? 5
        : Number(req.body.lowStockThreshold);

    if (name.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Product name must be at least 2 characters long.",
      });
    }

    if (description.length < 5) {
      return res.status(400).json({
        success: false,
        message: "Product description must be at least 5 characters long.",
      });
    }

    if (!categoryId) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid category.",
      });
    }

    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number.",
      });
    }

    if (!Number.isInteger(stock) || stock < 0) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a whole number of 0 or greater.",
      });
    }

    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
      return res.status(400).json({
        success: false,
        message: "Low-stock threshold must be a whole number of 0 or greater.",
      });
    }

    const imageCheck = validateImageUrl(req.body?.imageUrl);
    if (!imageCheck.valid) {
      return res.status(400).json({
        success: false,
        message: imageCheck.message,
      });
    }

    const specsCheck = validateSpecs(req.body?.specs);
    if (!specsCheck.valid) {
      return res.status(400).json({
        success: false,
        message: specsCheck.message,
      });
    }

    const db = await getDb();
    const category = await db.orm.public.Category.where((c) =>
      c.id.eq(categoryId)
    ).first();

    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Selected category does not exist.",
      });
    }

    const { BigNumber } = await import("@prisma/orm-postgres/runtime");

    const created = await db.orm.public.Product.create({
      name,
      description,
      price: new BigNumber(price.toFixed(2)),
      stock,
      lowStockThreshold,
      imageUrl: imageCheck.value,
      specs: specsCheck.value,
      categoryId,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      data: formatProduct(created, category),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const id = typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required.",
      });
    }

    const db = await getDb();
    const existing = await db.orm.public.Product.where((p) =>
      p.id.eq(id)
    ).first();

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const updateData = { updatedAt: new Date() };

    if (req.body?.name !== undefined) {
      const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
      if (name.length < 2) {
        return res.status(400).json({
          success: false,
          message: "Product name must be at least 2 characters long.",
        });
      }
      updateData.name = name;
    }

    if (req.body?.description !== undefined) {
      const description =
        typeof req.body.description === "string"
          ? req.body.description.trim()
          : "";
      if (description.length < 5) {
        return res.status(400).json({
          success: false,
          message: "Product description must be at least 5 characters long.",
        });
      }
      updateData.description = description;
    }

    if (req.body?.price !== undefined) {
      const price = Number(req.body.price);
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "Price must be a valid non-negative number.",
        });
      }
      const { BigNumber } = await import("@prisma/orm-postgres/runtime");
      updateData.price = new BigNumber(price.toFixed(2));
    }

    if (req.body?.stock !== undefined) {
      const stock = Number(req.body.stock);
      if (!Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({
          success: false,
          message: "Stock must be a whole number of 0 or greater.",
        });
      }
      updateData.stock = stock;
    }

    if (req.body?.lowStockThreshold !== undefined) {
      const threshold = Number(req.body.lowStockThreshold);
      if (!Number.isInteger(threshold) || threshold < 0) {
        return res.status(400).json({
          success: false,
          message: "Low-stock threshold must be a whole number of 0 or greater.",
        });
      }
      updateData.lowStockThreshold = threshold;
    }

    if (req.body?.imageUrl !== undefined) {
      const imageCheck = validateImageUrl(req.body.imageUrl);
      if (!imageCheck.valid) {
        return res.status(400).json({
          success: false,
          message: imageCheck.message,
        });
      }
      updateData.imageUrl = imageCheck.value;
    }

    if (req.body?.specs !== undefined) {
      const specsCheck = validateSpecs(req.body.specs);
      if (!specsCheck.valid) {
        return res.status(400).json({
          success: false,
          message: specsCheck.message,
        });
      }
      updateData.specs = specsCheck.value;
    }

    let nextCategoryId = existing.categoryId;
    if (req.body?.categoryId !== undefined) {
      const categoryId =
        typeof req.body.categoryId === "string"
          ? req.body.categoryId.trim()
          : "";
      if (!categoryId) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid category.",
        });
      }
      const category = await db.orm.public.Category.where((c) =>
        c.id.eq(categoryId)
      ).first();
      if (!category) {
        return res.status(400).json({
          success: false,
          message: "Selected category does not exist.",
        });
      }
      updateData.categoryId = categoryId;
      nextCategoryId = categoryId;
    }

    await db.orm.public.Product.where((p) => p.id.eq(id)).updateFirst(
      updateData
    );

    const [updated, category] = await Promise.all([
      db.orm.public.Product.where((p) => p.id.eq(id)).first(),
      db.orm.public.Category.where((c) => c.id.eq(nextCategoryId)).first(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      data: formatProduct(updated, category || null),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProductStock(req, res, next) {
  try {
    const id = typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required.",
      });
    }

    const stock = Number(req.body?.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a whole number of 0 or greater.",
      });
    }

    const db = await getDb();
    const existing = await db.orm.public.Product.where((p) =>
      p.id.eq(id)
    ).first();

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const updateData = { stock, updatedAt: new Date() };

    if (req.body?.lowStockThreshold !== undefined) {
      const threshold = Number(req.body.lowStockThreshold);
      if (!Number.isInteger(threshold) || threshold < 0) {
        return res.status(400).json({
          success: false,
          message: "Low-stock threshold must be a whole number of 0 or greater.",
        });
      }
      updateData.lowStockThreshold = threshold;
    }

    await db.orm.public.Product.where((p) => p.id.eq(id)).updateFirst(
      updateData
    );

    const [updated, category] = await Promise.all([
      db.orm.public.Product.where((p) => p.id.eq(id)).first(),
      db.orm.public.Category.where((c) => c.id.eq(existing.categoryId)).first(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Stock updated successfully.",
      data: formatProduct(updated, category || null),
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const id = typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required.",
      });
    }

    const db = await getDb();
    const existing = await db.orm.public.Product.where((p) =>
      p.id.eq(id)
    ).first();

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const orderItem = await db.orm.public.OrderItem.where((oi) =>
      oi.productId.eq(id)
    ).first();

    if (orderItem) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete a product that appears in existing orders. Set its stock to 0 instead.",
      });
    }

    await db.orm.public.Product.where((p) => p.id.eq(id)).deleteFirst();

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateProductStock,
  deleteProduct,
};
