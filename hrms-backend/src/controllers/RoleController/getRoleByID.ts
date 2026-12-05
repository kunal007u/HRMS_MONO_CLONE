
import type { Request, Response } from "express";
import Role from "../../model/roles.model.js";
import Route from "../../model/route.model.js";
import { statusCodes } from "../../utils/statusCodes.js";
import { errorResponseFunc, successResponseFunc } from "../../utils/responseFunction.js";

export const getRoleById = async (req:Request, res:Response) => {
    try {
        const roleId = req.params.id;
        const role = await Role.findOne({
            where: { id: roleId },
            attributes: ["id", "name", "isActive"],
            include: [
                {
                    model: Route,
                    attributes: ["id", "name"],
                    through: {
                        attributes: {
                            exclude: [
                                "createdAt",
                                "deletedAt",
                                "updatedAt",
                                "roleId",
                                "routeId",
                            ],
                        },
                    },
                },
            ],
        });
        return res.status(statusCodes.success).send(
            successResponseFunc({
                message: "Role fetched successfully",
                code: statusCodes.success,
                type: "success",
                data: role,
                name: "Role",
            }
            )
        );
    } catch (err) {
        return res.status(statusCodes.internalServerError).send(
            errorResponseFunc(
                {
                    message: "Error while fetching role",
                    code: statusCodes.internalServerError,
                    type: "error",
                    error: err,
                }
            )
        );
    }
};

