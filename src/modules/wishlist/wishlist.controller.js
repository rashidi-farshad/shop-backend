import * as wishlistService from "./wishlist.service.js";
import { successResponse } from "../../shared/apiResponse.js";

const body = (req) => req.validated?.body ?? req.body;
const params = (req) => req.validated?.params ?? req.params;

export const getWishlist = async (req, res) => successResponse(res, await wishlistService.getWishlist(req.user.id));
export const addItem = async (req, res) => successResponse(res, await wishlistService.addItem(req.user.id, body(req).productId), 201);
export const removeItem = async (req, res) => successResponse(res, await wishlistService.removeItem(req.user.id, params(req).productId));
