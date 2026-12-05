import { verifyToken } from "../middlewares/auth.js";
import RoleController from "../controllers/RoleController/index.js";
import { Router } from "express";

const router = Router();

router.get("/getAllRoles", [verifyToken], RoleController.getAllRoles);
router.post('/deleteRole/:id', [verifyToken],  RoleController.deleteRole);
router.get("/getAllRoutes", [verifyToken], RoleController.getAllRoutes);
router.post("/createRole", [verifyToken], RoleController.createRole);
router.get("/getRoleById/:id", [verifyToken], RoleController.getRoleById);
export default router;