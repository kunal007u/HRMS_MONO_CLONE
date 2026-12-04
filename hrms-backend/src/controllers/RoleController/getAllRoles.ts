import type { Request, Response } from "express";
import Role from "../../model/roles.model.js";


export const getAllRoles = async (req: Request, res: Response) => {
    try {
        const roles = await Role.findAll({
            // attributes: ['id', 'name', 'isActive'],
            order: [['name', 'ASC']]
        })

        return res.status(200).json({
            status: "success",
            message: "Roles fetched successfully",
            data: roles
        })

    } catch (error: any) {
        console.error("Error fetching roles:", error);
        return res.status(500).json({
            status: "error",
            message: "An error occurred while fetching roles",
            error: error.message
        });
    }
}