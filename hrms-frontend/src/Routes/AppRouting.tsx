import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import PublicLayout from '../Layout/PublicLayout/PublicLayout';
import { Routing } from './routing';
import MainLayout from '../Layout/MainLayout/MainLayout';
import ProtectedRoute from './ProtectedRoute';


const router = createBrowserRouter([
    {
        path: "/",
        element: <Navigate to={Routing.Login} replace />,
    },
    {
        element: <PublicLayout />,
        children: [
            {
                path: Routing.Login,
                lazy: () =>
                    import("../pages/Accounts/Login").then((module) => ({
                        Component: module.default,
                    })),
            },
          
        ],
    },
    {
        element: <ProtectedRoute />,
        children: [
            {
                element: <MainLayout />,
                children: [
                    {
                        path: Routing.AdminDashboard,
                        lazy: () =>
                            import("../pages/Dashbord/Admin_Dashbord").then((module) => ({
                                Component: module.default,
                            })),
                    },
                    {
                        path: Routing.EmployeeDashboard,
                        lazy: () =>
                            import("../pages/Dashbord/EmployeeDashboard").then((module) => ({
                                Component: module.default,
                            })),
                    },
                    {
                        path: Routing.AllEmployee,
                        lazy: () =>
                            import("../pages/Employee/All-Employee").then((module) => ({
                                Component: module.default,
                            })),
                    },
                    {   
                        path: Routing.PersonalDetails,
                        lazy: () =>
                            import("../pages/Employee/PersonalDetails").then((module) => ({
                                Component: module.default,
                            })),
                    },
                    {
                        path: Routing.Roles,
                        lazy: () =>
                            import("../pages/HR/RoutePermission/Role").then((module) => ({
                                Component: module.default,
                            })),
                    },
                    {
                        path: Routing.AddRole,
                        lazy: () =>
                            import("../pages/HR/RoutePermission/RoutePermission").then(
                                (module) => ({
                                    Component: module.default,
                                })
                            ),
                    },{
                        path: Routing.EditRole,
                        lazy: () =>
                            import("../pages/HR/RoutePermission/RoutePermission").then(
                                (module) => ({
                                    Component: module.default,
                                })
                            ),
                    },
                    {
                    }
                ],
            
            }
        ]
    }
])
export default function AppRouting() {
    return <RouterProvider router={router} />;
}