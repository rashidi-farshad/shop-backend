import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes.js";
import usersRoutes from "../modules/users/users.routes.js";
import addressesRoutes from "../modules/addresses/addresses.routes.js";
import { adminProductRoutes, publicProductsRoutes } from "../modules/products/products.routes.js";
import cartRoutes from "../modules/cart/cart.routes.js";
import wishlistRoutes from "../modules/wishlist/wishlist.routes.js";

const router = Router();

// routes
router.use("/auth", authRoutes);
router.use("/users", usersRoutes);
router.use("/addresses", addressesRoutes);
router.use("/products", publicProductsRoutes);
router.use("/admin", adminProductRoutes);
router.use("/cart", cartRoutes);
router.use("/wishlist", wishlistRoutes);

export default router;
