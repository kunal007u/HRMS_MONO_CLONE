import type { AxiosResponse } from "axios";
import type { ApiResponseModel } from "./api";
import type { IRoleModel } from "../Model/role";
import httpService from "./httpService";


const endPointBaseURL = "role"

const getAllRole = async (): Promise<AxiosResponse<ApiResponseModel<Array<IRoleModel>>>> =>
    httpService.get<ApiResponseModel<Array<IRoleModel>>>(`${endPointBaseURL}/getAllRoles`);

const deleteRole = async (roleId: number | string): Promise<AxiosResponse<ApiResponseModel<boolean>>> =>
    httpService.put<ApiResponseModel<boolean>>(`${endPointBaseURL}/deleteRole/${roleId}`);

export default {
    getAllRole,
    deleteRole
}