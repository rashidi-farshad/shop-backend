import * as cartService from "./cart.service.js";
import { successResponse } from "../../shared/apiResponse.js";

const body = (req) => req.validated?.body ?? req.body;
const params = (req) => req.validated?.params ?? req.params;

export const getCart = async (req, res) => successResponse(res, await cartService.getCart(req.user.id));
export const addItem = async (req, res) => {
  const { variantId, quantity } = body(req);
  return successResponse(res, await cartService.addItem(req.user.id, variantId, quantity), 201);
};
export const updateItem = async (req, res) => {
  const { itemId } = params(req);
  return successResponse(res, await cartService.updateItem(req.user.id, itemId, body(req).quantity));
};
export const removeItem = async (req, res) => {
  const { itemId } = params(req);
  return successResponse(res, await cartService.removeItem(req.user.id, itemId));
};
