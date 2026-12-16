import { z } from "zod";

const positiveId = z.coerce.number().int().positive();
const nullablePositiveId = z.union([z.null(), positiveId]);
const slug = z.string().trim().min(1).max(220).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const categorySlug = z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const imageSchema = z.object({
  imageUrl: z.string().trim().url().max(500),
  sortOrder: z.number().int().min(0).max(32767).optional(),
  isMain: z.boolean().optional(),
}).strict();

export const listProductsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().min(1).max(200).optional(),
  categoryId: positiveId.optional(),
  minPrice: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
  maxPrice: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
  sizeId: positiveId.optional(),
  colorId: positiveId.optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "name_asc"]).default("newest"),
}).strict().refine((value) => value.minPrice === undefined || value.maxPrice === undefined || value.minPrice <= value.maxPrice, {
  path: ["maxPrice"],
  message: "maxPrice must be greater than or equal to minPrice.",
});

export const productSlugSchema = z.object({ slug });
export const productIdSchema = z.object({ productId: positiveId });
export const categoryIdSchema = z.object({ categoryId: positiveId });
export const variantIdSchema = z.object({ productId: positiveId, variantId: positiveId });

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: categorySlug,
  description: z.string().trim().max(5000).nullable().optional(),
  parentId: nullablePositiveId.optional(),
  isActive: z.boolean().optional(),
}).strict();

export const updateCategorySchema = createCategorySchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: "At least one category field must be provided.",
});

const productFieldsSchema = z.object({
  categoryId: positiveId,
  name: z.string().trim().min(2).max(200),
  slug,
  description: z.string().trim().max(10000).nullable().optional(),
  price: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  discountPercent: z.number().int().min(0).max(100).optional(),
  isActive: z.boolean().optional(),
  images: z.array(imageSchema).max(50).optional(),
}).strict();

const hasAtMostOneMainImage = (value) =>
  !value.images?.filter((image) => image.isMain).length ||
  value.images.filter((image) => image.isMain).length === 1;

export const createProductSchema = productFieldsSchema.refine(hasAtMostOneMainImage, {
  path: ["images"],
  message: "Only one image may be marked as main.",
});

export const updateProductSchema = productFieldsSchema.partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one product field must be provided.",
  })
  .refine(hasAtMostOneMainImage, {
    path: ["images"],
    message: "Only one image may be marked as main.",
  });

export const createVariantSchema = z.object({
  colorName: z.string().trim().min(1).max(50),
  colorCode: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  sizeName: z.string().trim().min(1).max(30),
  sku: z.string().trim().min(1).max(100),
  stock: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
}).strict();

export const updateVariantSchema = z.object({
  sku: z.string().trim().min(1).max(100).optional(),
  stock: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: "At least one variant field must be provided.",
});

export const createImageSchema = imageSchema;
