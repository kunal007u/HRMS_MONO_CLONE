import type { Request, Response } from "express";
import Role from "../../model/roles.model.js";
import { constants } from "../../utils/constants.js";
import { statusCodes } from "../../utils/statusCodes.js";
import { errorResponseFunc } from "../../utils/responseFunction.js";
import { responseMessages } from "../../utils/responseMessages.js";
import Permissions from "../../model/permission.model.js";
import Employees from "../../model/employee.model.js";
import db from "../../../config/database.js";

export const deleteRole = async (req: Request, res: Response) => {
    const roleId = req.params.id;

    try {
        const role = await Role.findOne({ where: { id: roleId } });

        if (!role) {

            return res.status(statusCodes.notFound).send(
                errorResponseFunc({

                    message: "Role does not exist.",
                    error: responseMessages.notFound,
                    code: statusCodes.badRequest,
                    type: constants.NOTFOUND
                })
            )
        }

        // If the role is admin role, prevent deletion
        if ((role as any).name === constants.ADMIN) {
            return res.status(statusCodes.badRequest).send(
                errorResponseFunc({
                    message: "Admin role cannot be deleted.",
                    error: responseMessages.badRequest,
                    code: statusCodes.badRequest,
                    type: constants.BADREQUEST
                })
            );
        }

        await db.sequelize.transaction(async (t) => {
            await Permissions.destroy({ where: { roleId: roleId }, transaction: t });
            await Employees.update(
                {
                    roleId: null,
                    isActive: constants.INACTIVE,
                },
                {
                    where: { roleId },
                    transaction: t,
                }
            );

            await Role.destroy({ where: { id: roleId }, transaction: t });

        })

        return res.status(statusCodes.success).send(
            errorResponseFunc({
                message: "Role deleted successfully.",
                error: responseMessages.success,
                code: statusCodes.success,
                type: constants.SUCCESS
            })
        );
    }
    catch (error: any) {
        console.error("Error deleting role:", error);
        return res.status(statusCodes.internalServerError).send(
            errorResponseFunc({
                message: "An error occurred while deleting the role.",
                error: responseMessages.internalServerError,
                code: statusCodes.internalServerError,
                type: constants.ERROR
            })
        );
    }
}