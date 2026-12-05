import type { Request, Response } from "express"
import { errorResponseFunc } from "../../utils/responseFunction.js"
import { statusCodes } from "../../utils/statusCodes.js"
import Role from "../../model/roles.model.js";
import Permissions from "../../model/permission.model.js";

export const createRole = async (req: Request, res: Response) => {
    try {
        const { name, permissions, isActive } = req.body;

        if (!name || !permissions) {
            return res.status(statusCodes.badRequest).send(
                errorResponseFunc({
                    message: "Name and permissions are required",
                    error: null,
                    code: statusCodes.badRequest,
                    type: "error",
                })
            )
        }

        // To create we can use findOrCreate method of sequelize, which will check if the role already exists, if it does it will return the existing role, if not it will create a new role. it will return an array with the first element being the role and the second element being a boolean indicating whether the role was created or not.
        const [role, isCreated] = await Role.findOrCreate({
            where: { name },
            defaults: { name, isActive }
        });

        if (!isCreated) {
            return res.status(statusCodes.conflict).send(
                errorResponseFunc({
                    message: "Role already exists",
                    error: null,
                    code: statusCodes.conflict,
                    type: "error",
                })
            )
        }

        let permissionData = permissions.map((permission: any) => {
            return {
                roleId: role.id,
                routeId: permission.routeId,
                canCreate: permission.canCreate,
                canRead: permission.canRead,
                canUpdate: permission.canUpdate,
                canDelete: permission.canDelete,
            }
        })

        if (permissionData.length === 0) {
            return res.status(statusCodes.badRequest).send(
                errorResponseFunc({
                    message: "No valid permissions provided",
                    error: null,
                    code: statusCodes.badRequest,
                    type: "error",
                })
            )
        }

        const createdPermission = await Permissions.bulkCreate(permissionData);

        return res.status(statusCodes.created).send({
            message: "Role created successfully",
            data: {
                role,
                permissions: createdPermission,
            },
            code: statusCodes.created,
            type: "success",
        })

    } catch (err) {
        return res.status(statusCodes.internalServerError).send(
            errorResponseFunc({
                message: "Error while creating role",
                code: statusCodes.internalServerError,
                type: "error",
                error: err,
            })
        )
    }
}