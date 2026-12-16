import { Router } from "express";
import authenticate from "../../middlewares/authenticate.js";
import { validate } from "../../middlewares/validate.js";
import * as controller from "./wishlist.controller.js";
import { addWishlistItemSchema, wishlistProductIdSchema } from "./wishlist.validation.js";

const router = Router();
router.use(authenticate);
router.get("/", controller.getWishlist);
router.post("/items", validate(addWishlistItemSchema), controller.addItem);
router.delete("/items/:productId", validate(wishlistProductIdSchema, "params"), controller.removeItem);

export default router;
