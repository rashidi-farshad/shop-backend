import * as wishlistRepository from "./wishlist.repository.js";
import { transaction } from "../../database/transaction.js";
import { AppError } from "../../errors/AppError.js";

export const getWishlist = async (userId) => {
  const wishlist = await wishlistRepository.findWishlistByUserId(userId);
  const items = wishlist ? await wishlistRepository.listWishlistItems(wishlist.id) : [];
  return { id: wishlist?.id ?? null, items };
};

export const addItem = async (userId, productId) => {
  return transaction(async (db) => {
    const wishlist = await wishlistRepository.findOrCreateWishlist(userId, db);
    const product = await wishlistRepository.findActiveProductForShare(productId, db);
    if (!product) throw new AppError("Active product not found.", 404);
    return wishlistRepository.addWishlistItem(wishlist.id, productId, db);
  });
};

export const removeItem = async (userId, productId) => {
  return transaction(async (db) => {
    const wishlist = await wishlistRepository.findWishlistByUserId(userId, db);
    if (!wishlist) throw new AppError("Wishlist item not found.", 404);
    const deleted = await wishlistRepository.removeWishlistItem(wishlist.id, productId, db);
    if (!deleted) throw new AppError("Wishlist item not found.", 404);
    return { productId };
  });
};
