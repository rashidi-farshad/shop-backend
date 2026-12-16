import { Router } from "express";
import authenticate from "../../middlewares/authenticate.js";
import { validate } from "../../middlewares/validate.js";
import * as controller from "./addresses.controller.js";
import {
  addressIdSchema,
  createAddressSchema,
  updateAddressSchema,
} from "./addresses.validation.js";

const router = Router();

router.use(authenticate);
router.get("/", controller.list);
router.post("/", validate(createAddressSchema), controller.create);
router.get(
  "/:addressId",
  validate(addressIdSchema, "params"),
  controller.getOne,
);

router.patch(
  "/:addressId",
  validate(addressIdSchema, "params"),
  validate(updateAddressSchema),
  controller.update,
);
router.delete(
  "/:addressId",
  validate(addressIdSchema, "params"),
  controller.remove,
);
router.patch(
  "/:addressId/default",
  validate(addressIdSchema, "params"),
  controller.makeDefault,
);

export default router;
