import { describe, expect, it } from "vitest";
import {
  createProductSchema,
  listProductsSchema,
  updateProductSchema,
  createVariantSchema,
} from "../../src/modules/products/products.validation.js";

describe("Products validation", () => {
  it("applies pagination and sort defaults", () => {
    expect(listProductsSchema.parse({})).toMatchObject({ page: 1, limit: 20, sort: "newest" });
  });

  it("rejects inverted price ranges and unsupported sort fields", () => {
    expect(listProductsSchema.safeParse({ minPrice: 100, maxPrice: 20 }).success).toBe(false);
    expect(listProductsSchema.safeParse({ sort: "random" }).success).toBe(false);
  });

  it("requires a valid base product and rejects multiple main images", () => {
    const product = {
      categoryId: 1,
      name: "T-Shirt",
      slug: "t-shirt",
      price: 250000,
      images: [
        { imageUrl: "https://cdn.example/a.jpg", isMain: true },
        { imageUrl: "https://cdn.example/b.jpg", isMain: true },
      ],
    };
    expect(createProductSchema.safeParse(product).success).toBe(false);
    expect(createProductSchema.safeParse({ ...product, images: [] }).success).toBe(true);
  });

  it("requires an actual change in product patches", () => {
    expect(updateProductSchema.safeParse({}).success).toBe(false);
    expect(updateProductSchema.safeParse({ stock: 5 }).success).toBe(false);
  });

  it("validates variant inventory and color code", () => {
    const variant = { colorName: "Black", colorCode: "#000000", sizeName: "M", sku: "TS-BLK-M", stock: 4 };
    expect(createVariantSchema.safeParse(variant).success).toBe(true);
    expect(createVariantSchema.safeParse({ ...variant, stock: -1 }).success).toBe(false);
    expect(createVariantSchema.safeParse({ ...variant, colorCode: "black" }).success).toBe(false);
  });
});
