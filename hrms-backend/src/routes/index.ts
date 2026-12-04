import { Router } from "express";
import authRoutes from "./authRoute.js";
import roleRoutes from "./roleRoute.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/role", roleRoutes);


export default router;