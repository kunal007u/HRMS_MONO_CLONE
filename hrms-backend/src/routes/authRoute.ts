import { employeeLogin } from "../controllers/EmployeeController/employeeLogin.js";
import { verifyToken } from "../middlewares/auth.js";
import { readPermission } from "../controllers/AdminController/readPermission.js";
import { notificationStream } from "../controllers/notificationController.js";
import { Router } from "express";

const router = Router();

router.get("/readPermission", [verifyToken], readPermission);
router.post("/employeeLogin", employeeLogin);
router.get("/notifications", notificationStream);


export default router;