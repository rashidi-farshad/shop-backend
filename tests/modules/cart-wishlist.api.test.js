import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const services = vi.hoisted(() => ({
  getCart: vi.fn(), addCartItem: vi.fn(), updateCartItem: vi.fn(), removeCartItem: vi.fn(),
  getWishlist: vi.fn(), addWishlistItem: vi.fn(), removeWishlistItem: vi.fn(),
}));

vi.mock("../../src/modules/cart/cart.service.js", () => ({
  getCart: services.getCart,
  addItem: services.addCartItem,
  updateItem: services.updateCartItem,
  removeItem: services.removeCartItem,
}));
vi.mock("../../src/modules/wishlist/wishlist.service.js", () => ({
  getWishlist: services.getWishlist,
  addItem: services.addWishlistItem,
  removeItem: services.removeWishlistItem,
}));
vi.mock("../../src/modules/auth/auth.utils.js", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    verifyAccessToken: vi.fn((token) => {
      if (token !== "customer-token") throw new Error("Invalid token");
      return { sub: "41", role: "customer", type: "access" };
    }),
  };
});

const { default: app } = await import("../../src/app.js");

beforeEach(() => vi.clearAllMocks());

describe("Cart and wishlist API routes", () => {
  it("requires authentication for cart access", async () => {
    const response = await request(app).get("/api/v1/cart");
    expect(response.status).toBe(401);
    expect(services.getCart).not.toHaveBeenCalled();
  });

  it("returns only the authenticated user's cart", async () => {
    services.getCart.mockResolvedValue({ id: 8, items: [], subtotal: "0" });
    const response = await request(app)
      .get("/api/v1/cart")
      .set("Authorization", "Bearer customer-token");
    expect(response.status).toBe(200);
    expect(services.getCart).toHaveBeenCalledWith(41);
  });

  it("validates cart item quantity before invoking business logic", async () => {
    const response = await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", "Bearer customer-token")
      .send({ variantId: 3, quantity: 0 });
    expect(response.status).toBe(400);
    expect(services.addCartItem).not.toHaveBeenCalled();
  });

  it("forwards validated cart additions to the service", async () => {
    services.addCartItem.mockResolvedValue({ id: 5, variant_id: 3, quantity: 2 });
    const response = await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", "Bearer customer-token")
      .send({ variantId: 3, quantity: 2 });
    expect(response.status).toBe(201);
    expect(services.addCartItem).toHaveBeenCalledWith(41, 3, 2);
  });

  it("validates wishlist product IDs and scopes operations to the user", async () => {
    services.addWishlistItem.mockResolvedValue({ id: 7, product_id: 12 });
    const invalid = await request(app)
      .post("/api/v1/wishlist/items")
      .set("Authorization", "Bearer customer-token")
      .send({ productId: -1 });
    expect(invalid.status).toBe(400);
    expect(services.addWishlistItem).not.toHaveBeenCalled();

    const valid = await request(app)
      .post("/api/v1/wishlist/items")
      .set("Authorization", "Bearer customer-token")
      .send({ productId: 12 });
    expect(valid.status).toBe(201);
    expect(services.addWishlistItem).toHaveBeenCalledWith(41, 12);
  });
});
