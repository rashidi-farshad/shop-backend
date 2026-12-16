import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import authenticate from "../../middlewares/authenticate.js";
import requireAdmin from "../../middlewares/requireAdmin.js";
import * as controller from "./products.controller.js";
import * as validation from "./products.validation.js";

export const publicProductsRoutes = Router();
publicProductsRoutes.get("/categories", controller.listCategories);
publicProductsRoutes.get(
  "/",
  validate(validation.listProductsSchema, "query"),
  controller.listProducts,
);
publicProductsRoutes.get(
  "/:slug",
  validate(validation.productSlugSchema, "params"),
  controller.getProduct,
);

export const adminProductRoutes = Router();
adminProductRoutes.use(authenticate, requireAdmin);
adminProductRoutes.get("/categories", controller.listAdminCategories);
adminProductRoutes.post(
  "/categories",
  validate(validation.createCategorySchema),
  controller.createCategory,
);
adminProductRoutes.patch(
  "/categories/:categoryId",
  validate(validation.categoryIdSchema, "params"),
  validate(validation.updateCategorySchema),
  controller.updateCategory,
);
adminProductRoutes.post(
  "/products",
  validate(validation.createProductSchema),
  controller.createProduct,
);
adminProductRoutes.patch(
  "/products/:productId",
  validate(validation.productIdSchema, "params"),
  validate(validation.updateProductSchema),
  controller.updateProduct,
);
adminProductRoutes.post(
  "/products/:productId/variants",
  validate(validation.productIdSchema, "params"),
  validate(validation.createVariantSchema),
  controller.createVariant,
);
adminProductRoutes.patch(
  "/products/:productId/variants/:variantId",
  validate(validation.variantIdSchema, "params"),
  validate(validation.updateVariantSchema),
  controller.updateVariant,
);
