import * as cartRepository from "./cart.repository.js";
import { transaction } from "../../database/transaction.js";
import { AppError } from "../../errors/AppError.js";

const unavailableVariant = () => new AppError("Product variant is unavailable.", 409);

export const getCart = async (userId) => {
  const cart = await cartRepository.findCartByUserId(userId);
  const items = cart ? await cartRepository.listCartItems(cart.id) : [];
  const subtotal = items.reduce(
    (total, item) => item.is_available ? total + BigInt(item.line_total) : total,
    0n,
  );
  return { id: cart?.id ?? null, items, subtotal: subtotal.toString() };
};

export const addItem = async (userId, variantId, quantity) => {
  return transaction(async (db) => {
    const cart = await cartRepository.findOrCreateCart(userId, db);
    await cartRepository.lockCart(cart.id, db);
    const variant = await cartRepository.findAvailableVariantForShare(variantId, db);
    if (!variant) throw unavailableVariant();

    const currentItem = await cartRepository.findCartItemByVariant(cart.id, variantId, db);
    const combinedQuantity = Number(currentItem?.quantity ?? 0) + quantity;
    if (combinedQuantity > variant.stock) {
      throw new AppError("Requested quantity exceeds available stock.", 409);
    }

    return cartRepository.upsertCartItem(cart.id, variantId, combinedQuantity, db);
  });
};

export const updateItem = async (userId, itemId, quantity) => {
  return transaction(async (db) => {
    const cart = await cartRepository.findCartByUserId(userId, db);
    if (!cart) throw new AppError("Cart item not found.", 404);
    await cartRepository.lockCart(cart.id, db);
    const item = await cartRepository.findCartItemById(cart.id, itemId, db);
    if (!item) throw new AppError("Cart item not found.", 404);

    const variant = await cartRepository.findAvailableVariantForShare(item.variant_id, db);
    if (!variant && quantity > item.quantity) throw unavailableVariant();
    if (variant && quantity > variant.stock) {
      throw new AppError("Requested quantity exceeds available stock.", 409);
    }

    return cartRepository.updateCartItemQuantity(cart.id, itemId, quantity, db);
  });
};

export const removeItem = async (userId, itemId) => {
  return transaction(async (db) => {
    const cart = await cartRepository.findCartByUserId(userId, db);
    if (!cart) throw new AppError("Cart item not found.", 404);
    await cartRepository.lockCart(cart.id, db);
    const deleted = await cartRepository.deleteCartItem(cart.id, itemId, db);
    if (!deleted) throw new AppError("Cart item not found.", 404);
    return { id: itemId };
  });
};
