const { getDb } = require("../lib/prisma");

async function getCategories(req, res, next) {
  try {
    const db = await getDb();
    const categories = await db.orm.public.Category.orderBy((c) =>
      c.name.asc()
    ).all();

    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getCategories };
