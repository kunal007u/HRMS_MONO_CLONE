import type { Request, Response } from "express";
import Route from "../../model/route.model.js";
import { statusCodes } from "../../utils/statusCodes.js";
import { errorResponseFunc, successResponseFunc } from "../../utils/responseFunction.js";


export const getAllRoutes = async(req: Request, res: Response) => {

   try{
      const routes = await Route.findAll({
         attributes: {
            exclude: ["createdAt", "updatedAt"],
         },
      })

      return res.status(statusCodes.success).send(
         successResponseFunc({
            message: "Routes fetched successfully",
            code: statusCodes.success,
            type: "success",
            data: routes,
            name: "Routes",
         })
      )
   }
   catch(err){
      return res.status(statusCodes.internalServerError).send(
         errorResponseFunc({
            message: "Error while fetching routes",
            code: statusCodes.internalServerError,
            type: "error",
            error: err,
         })
      )
   }
}