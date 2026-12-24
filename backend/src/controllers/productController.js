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

module.exports = { getProducts, getProductById };
