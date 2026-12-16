import { Router } from "express";
import authenticate from "../../middlewares/authenticate.js";
import { validate } from "../../middlewares/validate.js";
import * as controller from "./cart.controller.js";
import { addCartItemSchema, cartItemIdSchema, updateCartItemSchema } from "./cart.validation.js";

const router = Router();
router.use(authenticate);
router.get("/", controller.getCart);
router.post("/items", validate(addCartItemSchema), controller.addItem);
router.patch("/items/:itemId", validate(cartItemIdSchema, "params"), validate(updateCartItemSchema), controller.updateItem);
router.delete("/items/:itemId", validate(cartItemIdSchema, "params"), controller.removeItem);

export default router;
