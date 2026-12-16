import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const products = vi.hoisted(() => ({
  listCategories: vi.fn(),
  listAdminCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  listProducts: vi.fn(),
  getProductBySlug: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  createVariant: vi.fn(),
  updateVariant: vi.fn(),
}));

vi.mock("../../src/modules/products/products.service.js", () => products);
vi.mock("../../src/modules/auth/auth.utils.js", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    verifyAccessToken: vi.fn((token) => ({
      sub: "1",
      role: token === "admin-token" ? "admin" : "customer",
      type: "access",
    })),
  };
});

const { default: app } = await import("../../src/app.js");

beforeEach(() => {
  vi.clearAllMocks();
  products.listCategories.mockResolvedValue([]);
  products.listAdminCategories.mockResolvedValue([]);
  products.createCategory.mockImplementation(async (data) => ({ id: 2, ...data }));
  products.listProducts.mockResolvedValue({ items: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } });
});

describe("Products API routes", () => {
  it("validates and forwards product search filters", async () => {
    const response = await request(app).get("/api/v1/products?page=2&limit=5&categoryId=4&sort=price_asc");
    expect(response.status).toBe(200);
    expect(products.listProducts).toHaveBeenCalledWith({
      page: 2, limit: 5, categoryId: 4, sort: "price_asc",
    });
  });

  it("rejects unsupported query parameters", async () => {
    const response = await request(app).get("/api/v1/products?sort=arbitrary");
    expect(response.status).toBe(400);
    expect(products.listProducts).not.toHaveBeenCalled();
  });

  it("blocks customer access to catalog administration", async () => {
    const response = await request(app)
      .get("/api/v1/admin/categories")
      .set("Authorization", "Bearer customer-token");
    expect(response.status).toBe(403);
    expect(products.listAdminCategories).not.toHaveBeenCalled();
  });

  it("allows admins to create categories", async () => {
    const response = await request(app)
      .post("/api/v1/admin/categories")
      .set("Authorization", "Bearer admin-token")
      .send({ name: "T-Shirts", slug: "t-shirts" });
    expect(response.status).toBe(201);
    expect(products.createCategory).toHaveBeenCalledWith({ name: "T-Shirts", slug: "t-shirts" });
  });

  it("requires authentication for administration", async () => {
    const response = await request(app).get("/api/v1/admin/categories");
    expect(response.status).toBe(401);
  });
});
