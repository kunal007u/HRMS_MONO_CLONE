import { camelCase } from "lodash";
import type { IPermissionRoute } from "../Model/permission/permissionM";
import { Skeleton, TableCell, TableRow } from "@mui/material";
import type { JSX } from "react/jsx-runtime";

export const camelizeKeys = (obj: any) => {
    if (Array.isArray(obj)) {
        return obj.map((v: any) => camelizeKeys(v));
    } else if (obj != null && obj.constructor === Object) {
        return Object.keys(obj).reduce(
            (result, key) => ({
                ...result,
                [camelCase(key)]: camelizeKeys(obj[key]),
            }),
            {},
        );
    }
    return obj;
};
export const TableRowsLoader = ({ rowsNum = 5, columnsNum = 1 }) => {
    const renderSkeletonCells = () => {
        const skeletonCells: JSX.Element[] = [];
        for (let i = 1; i < columnsNum; i++) {
            skeletonCells.push(
                <TableCell key={i}>
                    <Skeleton animation="wave" variant="text" />
                </TableCell>
            );
        }
        return skeletonCells;
    };

    return (
        <>
            {[...Array(rowsNum)].map((row, index) => (
                <TableRow key={index}>
                    <TableCell component="th" scope="row">
                        <Skeleton animation="wave" variant="text" />
                    </TableCell>
                    {renderSkeletonCells()}
                </TableRow>
            ))}
        </>
    );
};


export const getFirstPermittedPath = (routes: IPermissionRoute[]): string | null => {
    for (const route of routes) {
        console.log("Route:", route); // Debugging line to check the structure of each route
        if (route.path) {
            return route.path;
        }

        const childPath = getFirstPermittedPath(route.childRoute);

        if (childPath) {
            return childPath;
        }
    }

    return null;
};

export const hasActiveRoute = (
    route: IPermissionRoute,
    pathname: string
): boolean => {
    return (
        route.path === pathname ||
        route.childRoute.some((child) =>
            hasActiveRoute(child, pathname)
        )
    );
};

export const getModulePermission = (routes: IPermissionRoute[], modulePath: string): IPermissionRoute | null => {
    for (const route of routes) {
        if (route.path === modulePath) {
            return route;
        }

        const childPermission = getModulePermission(
            route.childRoute,
            modulePath
        );

        if (childPermission) {
            return childPermission;
        }
    }

    return null;
};