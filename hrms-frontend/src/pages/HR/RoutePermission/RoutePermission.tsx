import {
  Box,
  Button,
  Checkbox,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Field, Formik } from "formik";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import type { IRoleModel } from "../../../Model/role";
import type { IApplicationState } from "../../../Store/state/app-state";
import { Routing } from "../../../Routes/routing";
import roleService from "../../../Services/role-service";
import FormikCheckBox from "../../../Shared/formik-fields/FormikCheckBox";
import FormikInput from "../../../Shared/formik-fields/FormikInput";
import { getModulePermission } from "../../../Utils/commanFunctions";

import "./role.css";

const permissionColumns = [
  { key: "canCreate", label: "Create" },
  { key: "canRead", label: "Read" },
  { key: "canUpdate", label: "Update" },
  { key: "canDelete", label: "Delete" },
] as const;

const RoutePermission = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);

  const queryClient = useQueryClient();

  // These are the logged-in user's permissions.
  const permissions = useSelector(
    (state: IApplicationState) => state.UserData?.permissions
  );

  const permission = getModulePermission(
    permissions ?? [],
    Routing.Roles
  );

  const canCreate = permission?.canCreate === true;

  // These routes become the checkbox rows for the new role.
  const { data: routes, isLoading, isError, } = useQuery({
    queryKey: ["getAllRoutes"],
    queryFn: async () => {
      const response = await roleService.getAllRoutes();
      const data = response?.data?.data;

      if (!Array.isArray(data)) {
        throw new Error("Unable to load routes.");
      }

      return data;
    },
    enabled: canCreate, // Only fetch routes if the user has permission to create roles.
  });

  const { data: selectedRole, isLoading: isRoleLoading, isError: isRoleError, } = useQuery({
    queryKey: ["getRole", id],
    queryFn: async () => {
      if (!id) {
        throw new Error("Role ID is missing.");
      }

      const response = await roleService.getRolePermissionsByID(id);
      const role = response?.data?.data;

      if (!role) {
        throw new Error("Unable to load role.");
      }

      return role;
    },
    enabled: isEditMode,
  });

  const initialValues: IRoleModel = {
    name: selectedRole?.name ?? "",
    isActive: selectedRole?.isActive ?? true,

    permissions: (routes ?? []).map((route:any) => {
      const savedRoute = selectedRole?.routes?.find(
        (item) => item.id === route.id
      );

      const savedPermission = savedRoute?.permissions;

      return {
        routeId: route.id,
        name: route.name,
        canCreate: savedPermission?.canCreate ?? false,
        canRead: savedPermission?.canRead ?? false,
        canUpdate: savedPermission?.canUpdate ?? false,
        canDelete: savedPermission?.canDelete ?? false,
      };
    }),
  };
  
  const handleSubmit = async (values: IRoleModel) => {
    if (!canCreate) {
      toast.error("You do not have permission to create roles.");
      return;
    }

    const requestBody: IRoleModel = {
      name: values.name.trim(),
      isActive: true,
      permissions: (values.permissions ?? []).map((item) => ({
        routeId: item.routeId,
        canCreate: item.canCreate,
        canRead: item.canRead,
        canUpdate: item.canUpdate,
        canDelete: item.canDelete,
      })),
    };

    try {
      const response = await roleService.createRole(requestBody);
      const status = response?.data?.status;

      if (!status || status.code < 200 || status.code >= 300) {
        toast.error(status?.message || "Unable to create role.");
        return;
      }

      toast.success(status.message || "Role created successfully.");

      await queryClient.invalidateQueries({
        queryKey: ["getAllRoles"],
      });

      navigate(Routing.Roles);
    } catch {
      // Your current HTTP interceptor also displays API errors.
      toast.error("Unable to create role.");
    }
  };

  if (!canCreate) {
    return <p>You do not have permission to create roles.</p>;
  }

  if (isLoading || (isEditMode && isRoleLoading)) {
    return <p>Loading form...</p>;
  }

  if (isError || (isEditMode && isRoleError)) {
    return <p>Unable to load form. Please try again.</p>;
  }

  return (
    <section>
      <Formik
        initialValues={initialValues}
        enableReinitialize
        validate={(values) => {
          if (!values.name.trim()) {
            return { name: "Role name is required." };
          }

          return {};
        }}
        onSubmit={handleSubmit}
      >
        {({
          values,
          errors,
          touched,
          handleSubmit,
          setFieldValue,
          isSubmitting,
        }) => {
          const rolePermissions = values.permissions ?? [];

          return (
            <form onSubmit={handleSubmit} noValidate>
              <div className="page-title-with-action">
                <Button
                  size="medium"
                  variant="contained"
                  disableElevation
                  type="submit"
                  className="btn"
                  disabled={
                    isSubmitting ||
                    rolePermissions.length === 0
                  }
                >
                  {isSubmitting ? "Saving..." : "Save"}
                </Button>

                <Button
                  size="medium"
                  variant="outlined"
                  className="ml-1 outlinedBtn"
                  disableElevation
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => navigate(Routing.Roles)}
                >
                  Back
                </Button>
              </div>

              <Box className="white-box-graph">
                <Grid container spacing={3}>
                  <Grid size={{ sm: 6, xs: 12 }}>
                    <Field
                      label="Name"
                      type="text"
                      name="name"
                      component={FormikInput}
                      disabled={isSubmitting}
                    />

                    {touched.name && errors.name && (
                      <p role="alert">{errors.name}</p>
                    )}
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <TableContainer className="white-box">
                      <Table className="RolePermission-Table">
                        <TableHead
                          style={{ textAlign: "left" }}
                        >
                          <TableRow>
                            <TableCell sx={{ pb: 0 }}>
                              Route
                            </TableCell>

                            {permissionColumns.map(
                              ({ key, label }) => {
                                const selectedCount =
                                  rolePermissions.filter(
                                    (item) =>
                                      item[key]
                                  ).length;

                                return (
                                  <TableCell
                                    key={key}
                                    width={200}
                                    sx={{ pb: 0 }}
                                  >
                                    <Checkbox
                                      disabled={
                                        isSubmitting ||
                                        rolePermissions.length === 0
                                      }
                                      checked={
                                        rolePermissions.length > 0 &&
                                        selectedCount ===
                                        rolePermissions.length
                                      }
                                      indeterminate={
                                        selectedCount > 0 &&
                                        selectedCount <
                                        rolePermissions.length
                                      }
                                      onChange={(event) => {
                                        const checked =
                                          event.target.checked;

                                        setFieldValue(
                                          "permissions",
                                          rolePermissions.map(
                                            (item) => ({
                                              ...item,
                                              [key]: checked,
                                            })
                                          )
                                        );
                                      }}
                                    />
                                    {label}
                                  </TableCell>
                                );
                              }
                            )}
                          </TableRow>
                        </TableHead>

                        <TableBody>
                          {rolePermissions.map(
                            (item, index) => (
                              <TableRow
                                key={item.routeId}
                              >
                                <TableCell>
                                  {item.name}
                                </TableCell>

                                {permissionColumns.map(
                                  ({ key }) => (
                                    <TableCell
                                      key={key}
                                    >
                                      <Field
                                        name={`permissions.${index}.${key}`}
                                        checked={item[key]}
                                        component={FormikCheckBox}
                                        disabled={isSubmitting}
                                      />
                                    </TableCell>
                                  )
                                )}
                              </TableRow>
                            )
                          )}

                          {rolePermissions.length === 0 && (
                            <TableRow>
                              <TableCell colSpan={5}>
                                No routes found.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Grid>
                </Grid>
              </Box>
            </form>
          );
        }}
      </Formik>
    </section>
  );
};

export default RoutePermission;