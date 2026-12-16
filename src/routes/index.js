import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes.js";
import usersRoutes from "../modules/users/users.routes.js";
import addressesRoutes from "../modules/addresses/addresses.routes.js";

const router = Router();

// routes
router.use("/auth", authRoutes);
router.use("/users", usersRoutes);
router.use("/addresses", addressesRoutes);

export default router;
