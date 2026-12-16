import * as productsService from "./products.service.js";
import { successResponse } from "../../shared/apiResponse.js";

const validated = (req, property) => req.validated?.[property] ?? req[property];

export const listCategories = async (_req, res) => successResponse(res, await productsService.listCategories());
export const listAdminCategories = async (_req, res) => successResponse(res, await productsService.listAdminCategories());
export const createCategory = async (req, res) => successResponse(res, await productsService.createCategory(validated(req, "body")), 201);
export const updateCategory = async (req, res) => successResponse(res, await productsService.updateCategory(validated(req, "params").categoryId, validated(req, "body")));
export const listProducts = async (req, res) => successResponse(res, await productsService.listProducts(validated(req, "query")));
export const getProduct = async (req, res) => successResponse(res, await productsService.getProductBySlug(validated(req, "params").slug));
export const createProduct = async (req, res) => successResponse(res, await productsService.createProduct(validated(req, "body")), 201);
export const updateProduct = async (req, res) => successResponse(res, await productsService.updateProduct(validated(req, "params").productId, validated(req, "body")));
export const createVariant = async (req, res) => successResponse(res, await productsService.createVariant(validated(req, "params").productId, validated(req, "body")), 201);
export const updateVariant = async (req, res) => {
  const { productId, variantId } = validated(req, "params");
  return successResponse(res, await productsService.updateVariant(productId, variantId, validated(req, "body")));
};
