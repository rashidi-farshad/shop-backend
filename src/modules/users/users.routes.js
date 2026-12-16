import { Router } from "express";
import authenticate from "../../middlewares/authenticate.js";
import { validate } from "../../middlewares/validate.js";
import * as usersController from "./users.controller.js";
import { updateProfileSchema } from "./users.validation.js";

const router = Router();

router.use(authenticate);
router.get("/me", usersController.getMyProfile);
router.patch("/me", validate(updateProfileSchema), usersController.updateMyProfile);

export default router;
