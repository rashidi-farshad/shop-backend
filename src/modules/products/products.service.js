import * as productsRepository from "./products.repository.js";
import { transaction } from "../../database/transaction.js";
import { AppError } from "../../errors/AppError.js";

const throwConflict = (error, message) => {
  if (error.code === "23505") throw new AppError(message, 409);
  throw error;
};

const ensureCategory = async (categoryId, db) => {
  const category = await productsRepository.findCategoryById(categoryId, db);
  if (!category || !category.is_active) throw new AppError("Active category not found.", 404);
};

export const listCategories = () => productsRepository.listActiveCategories();
export const listAdminCategories = () => productsRepository.listAdminCategories();

export const createCategory = async (data) => {
  if (data.parentId !== undefined && data.parentId !== null) {
    await ensureCategory(data.parentId);
  }
  try {
    return await productsRepository.createCategory(data);
  } catch (error) {
    throwConflict(error, "A category with this slug already exists.");
  }
};

export const updateCategory = async (id, data) => {
  const category = await productsRepository.findCategoryById(id);
  if (!category) throw new AppError("Category not found.", 404);

  if (data.parentId !== undefined && data.parentId !== null) {
    await ensureCategory(data.parentId);
    if (await productsRepository.isDescendantCategory(id, data.parentId)) {
      throw new AppError("A category cannot be nested under itself or its descendant.", 400);
    }
  }

  try {
    return await productsRepository.updateCategory(id, data);
  } catch (error) {
    throwConflict(error, "A category with this slug already exists.");
  }
};

export const listProducts = async (filters) => {
  const result = await productsRepository.listActiveProducts(filters);
  return {
    items: result.items,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total: result.total,
      pages: Math.ceil(result.total / filters.limit),
    },
  };
};

export const getProductBySlug = async (slug) => {
  const product = await productsRepository.findActiveProductBySlug(slug);
  if (!product) throw new AppError("Product not found.", 404);
  return product;
};

export const createProduct = async (data) => {
  await ensureCategory(data.categoryId);
  try {
    return await transaction(async (db) => {
      const { images = [], ...productData } = data;
      const created = await productsRepository.createProduct(productData, db);
      if (images.length) await productsRepository.replaceProductImages(created.id, images, db);
      return productsRepository.findAdminProductById(created.id, db);
    });
  } catch (error) {
    throwConflict(error, "A product with this slug already exists.");
  }
};

export const updateProduct = async (id, data) => {
  if (data.categoryId !== undefined) await ensureCategory(data.categoryId);
  try {
    return await transaction(async (db) => {
      const current = await productsRepository.findAdminProductById(id, db);
      if (!current) throw new AppError("Product not found.", 404);
      const { images, ...productData } = data;
      await productsRepository.updateProduct(id, productData, db);
      if (images !== undefined) await productsRepository.replaceProductImages(id, images, db);
      return productsRepository.findAdminProductById(id, db);
    });
  } catch (error) {
    throwConflict(error, "A product with this slug already exists.");
  }
};

export const createVariant = async (productId, data) => {
  if (!(await productsRepository.findAdminProductById(productId))) {
    throw new AppError("Product not found.", 404);
  }
  try {
    return await transaction((db) => productsRepository.createProductVariant(productId, data, db));
  } catch (error) {
    throwConflict(error, "A variant with this SKU or color and size already exists.");
  }
};

export const updateVariant = async (productId, variantId, data) => {
  const product = await productsRepository.findAdminProductById(productId);
  if (!product) throw new AppError("Product not found.", 404);
  try {
    const variant = await productsRepository.updateProductVariant(productId, variantId, data);
    if (!variant) throw new AppError("Product variant not found.", 404);
    return variant;
  } catch (error) {
    throwConflict(error, "A variant with this SKU already exists.");
  }
};
