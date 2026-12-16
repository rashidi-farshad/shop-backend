import { beforeEach, describe, expect, it, vi } from "vitest";

const repositories = vi.hoisted(() => ({
  cart: {
    findOrCreateCart: vi.fn(), lockCart: vi.fn(), findAvailableVariantForShare: vi.fn(),
    findCartItemByVariant: vi.fn(), upsertCartItem: vi.fn(), findCartByUserId: vi.fn(),
    findCartItemById: vi.fn(), updateCartItemQuantity: vi.fn(), deleteCartItem: vi.fn(),
  },
  wishlist: {
    findWishlistByUserId: vi.fn(), findOrCreateWishlist: vi.fn(),
    findActiveProductForShare: vi.fn(), listWishlistItems: vi.fn(),
    addWishlistItem: vi.fn(), removeWishlistItem: vi.fn(),
  },
}));

vi.mock("../../src/modules/cart/cart.repository.js", () => repositories.cart);
vi.mock("../../src/modules/wishlist/wishlist.repository.js", () => repositories.wishlist);
vi.mock("../../src/database/transaction.js", () => ({
  transaction: (callback) => callback({ transaction: true }),
}));

const cartService = await import("../../src/modules/cart/cart.service.js");
const wishlistService = await import("../../src/modules/wishlist/wishlist.service.js");

beforeEach(() => vi.clearAllMocks());

describe("Cart and wishlist business rules", () => {
  it("rejects cart additions above the current stock", async () => {
    repositories.cart.findOrCreateCart.mockResolvedValue({ id: 2 });
    repositories.cart.findAvailableVariantForShare.mockResolvedValue({ id: 5, stock: 3 });
    repositories.cart.findCartItemByVariant.mockResolvedValue({ id: 9, quantity: 2 });

    await expect(cartService.addItem(41, 5, 2)).rejects.toMatchObject({ statusCode: 409 });
    expect(repositories.cart.upsertCartItem).not.toHaveBeenCalled();
  });

  it("adds the requested amount to an existing line when stock allows", async () => {
    repositories.cart.findOrCreateCart.mockResolvedValue({ id: 2 });
    repositories.cart.findAvailableVariantForShare.mockResolvedValue({ id: 5, stock: 5 });
    repositories.cart.findCartItemByVariant.mockResolvedValue({ id: 9, quantity: 2 });
    repositories.cart.upsertCartItem.mockResolvedValue({ id: 9, quantity: 4 });

    await cartService.addItem(41, 5, 2);
    expect(repositories.cart.upsertCartItem).toHaveBeenCalledWith(2, 5, 4, { transaction: true });
  });

  it("does not add unavailable products to a wishlist", async () => {
    repositories.wishlist.findOrCreateWishlist.mockResolvedValue({ id: 6 });
    repositories.wishlist.findActiveProductForShare.mockResolvedValue(null);

    await expect(wishlistService.addItem(41, 12)).rejects.toMatchObject({ statusCode: 404 });
    expect(repositories.wishlist.addWishlistItem).not.toHaveBeenCalled();
  });

  it("returns an empty cart without creating one", async () => {
    repositories.cart.findCartByUserId.mockResolvedValue(null);
    await expect(cartService.getCart(41)).resolves.toEqual({ id: null, items: [], subtotal: "0" });
    expect(repositories.cart.findOrCreateCart).not.toHaveBeenCalled();
  });
});
