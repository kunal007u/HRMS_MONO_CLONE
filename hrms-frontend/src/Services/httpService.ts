import axios, { AxiosError, type AxiosResponse } from "axios";
import { HttpStatusCode } from "../Shared/enums/https-status-code";
import { toast } from "react-toastify";
import messages from "../Shared/messages";
import { camelizeKeys } from "../Utils/commanFunctions";
import type { IApplicationState } from "../Store/state/app-state";
import store from "../Store/store";
import { adminLogout } from "../Store/Slice/authSlice";

axios.interceptors.request.use((config: any) => {

    const storeData: IApplicationState = store.getState() as IApplicationState;

    if (config.url) {
        config.url = import.meta.env.VITE_BASE_URL + "/" + config.url;
    }

    config.headers = {
        ...config.headers,
        'x-access-token': storeData?.UserData?.token,
    };

    return config;
}, (error: AxiosError) => {
    switch (error?.response?.status) {
        case HttpStatusCode.BadRequest:
        case HttpStatusCode.ConflictError:
        case HttpStatusCode.InternalServerError:
            toast.error(messages.InternalServerError);
            return;
    }
    return Promise.reject(messages.SomethingWentWrong);
},
);

axios.interceptors.response.use((response: AxiosResponse) => { return camelizeKeys(response); },
    (error: AxiosError | any) => {
        toast.error(error?.response?.data?.status?.message);
        switch (error.response?.status) {
            case HttpStatusCode.BadRequest:
            case HttpStatusCode.ConflictError:
            case HttpStatusCode.InternalServerError:
            case HttpStatusCode.Forbidden:
            case HttpStatusCode.NotFound:
                if ((error.response!.data as { message: string }).message) {
                    toast.error((error.response!.data as { message: string }).message);
                }
                return;
            case HttpStatusCode.Unauthorized:
                store.dispatch(adminLogout());
                return Promise.reject(error);
        }

        return Promise.reject(messages.SomethingWentWrong);
    },
);


export default {
    get: axios.get,
    post: axios.post,
    put: axios.put,
    delete: axios.delete,
    patch: axios.patch,
};