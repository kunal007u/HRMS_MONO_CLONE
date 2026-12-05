import type { AxiosResponse } from "axios";
import type { ApiResponseModel } from "./api";
import type { IRoleModel } from "../Model/role";
import httpService from "./httpService";
import type { IRoutesModel } from "../Model/routes/routesM";


const endPointBaseURL = "role"

const getAllRole = async (): Promise<AxiosResponse<ApiResponseModel<Array<IRoleModel>>>> =>
    httpService.get<ApiResponseModel<Array<IRoleModel>>>(`${endPointBaseURL}/getAllRoles`);

const deleteRole = async (roleId: number | string): Promise<AxiosResponse<ApiResponseModel<boolean>>> =>
    httpService.put<ApiResponseModel<boolean>>(`${endPointBaseURL}/deleteRole/${roleId}`);

const getRolePermissionsByID = async (roleId: number | string): Promise<AxiosResponse<ApiResponseModel<IRoleModel>>> =>
    httpService.get<ApiResponseModel<IRoleModel>>(`${endPointBaseURL}/getRoleById/${roleId}`);


const createRole = async (requestBody: IRoleModel): Promise<AxiosResponse<ApiResponseModel<boolean>>> =>
    httpService.post<ApiResponseModel<boolean>>(`${endPointBaseURL}/createRole`, requestBody);

const updateRole = async (requestBody: IRoleModel): Promise<AxiosResponse<ApiResponseModel<boolean>>> =>
    httpService.post<ApiResponseModel<boolean>>(`${endPointBaseURL}/updateRole`, requestBody);


const getAllRoutes = async (): Promise<AxiosResponse<ApiResponseModel<Array<IRoutesModel>>>> =>
    httpService.get<ApiResponseModel<Array<IRoutesModel>>>(`${endPointBaseURL}/getAllRoutes`);

export default {
    getAllRole,
    deleteRole,
    getRolePermissionsByID,
    createRole,
    updateRole,
    getAllRoutes
}