export interface IPermissionRoute {
    id: string;
    name: string;
    priority: number;
    path: string | null;
    canCreate: boolean;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    childRoute: IPermissionRoute[];
}