import { Box, Button } from '@mui/material'
import React from 'react'
import CustomShortingMuiTable from '../../../Shared/components/CustomShortingMuiTable/CustomShortingMuiTable'
import ConfirmDialog from '../../../Shared/components/ConfirmDialog'
import { useNavigate } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import roleService from '../../../Services/role-service'
import { DateUTCToLocalDateTimeString } from '../../../Utils/dateFormat'
import messages from '../../../Shared/messages'
import { toast } from 'react-toastify'
import { useSelector } from 'react-redux'
import type { IApplicationState } from '../../../Store/state/app-state'
import { getModulePermission } from '../../../Utils/commanFunctions'
import { Routing } from '../../../Routes/routing'

const Role = () => {
  const navigate = useNavigate();
  const [openConfirmDialog, setOpenConfirmDialog] = React.useState(false);
  const [deleteId, setDeleteId] = React.useState<number | string | undefined>();

  const permissions = useSelector(
    (state: IApplicationState) => state.UserData?.permissions
  );

  const permission = getModulePermission(
    permissions ?? [],
    Routing.Roles
  );

  const queryClient = useQueryClient();


  const handleAddClick = () => navigate(Routing.AddRole);

  
  // *********** Delete Role **********

  const handleDelete = (row: any) => {
    setDeleteId(row?.id);
    setOpenConfirmDialog(true);
  }

  const handleDeleteConfirm = async () => {
    const response = deleteId ? await roleService.deleteRole(deleteId) : null
    if (response?.data?.status?.code) {
      setOpenConfirmDialog(false);
      queryClient.invalidateQueries({ queryKey: ["getAllRoles"] })
      toast.success(response?.data?.status?.message);
    } else {
      toast.error(response?.data?.status?.message);
    }
  }

  // *********** Edit Role **********

  const handleEdit = (row: any) => {
    const PATH_PREFIX = import.meta.env.VITE_PATH_PREFIX;
    navigate(`${PATH_PREFIX}/hr/roles/all-roles/route-permission/${row.id}`);
  }

  // *********** Admin || HR || Employee **********
  const { data: AllRole, isLoading } = useQuery({
    queryKey: ["getAllRoles"],
    queryFn: async () => {
      const response = await roleService.getAllRole();
      return response?.data?.data;
    }
  })

  const columns = [
    { id: 'name', label: 'Name', },
    { id: 'updatedat', label: 'Updated At', },
    { id: 'actions', label: 'Actions', className: 'text-center' },
  ];

  const rows = AllRole?.map((row) => {
    return {
      id: row.id,
      name: row.name,
      updatedat: row?.updatedAt ? DateUTCToLocalDateTimeString(row?.updatedAt) : '',
    };
  })

  return (
    <>
      {/* {permission?.canCreate && ( */}
      <div className="add-role-btn">
        <Button variant="contained" className="btn-primary" style={{ backgroundColor: " #024d81" }} onClick={handleAddClick}>
          Add Role
        </Button>
      </div>
      {/* )} */}


      <Box className="white-box">
        <CustomShortingMuiTable
          columns={columns}
          rows={rows || []}
          isEditAccess
          isLoading={isLoading}
          isEditAction
          isDeleteAction
          onEdit={handleEdit}
          onDelete={handleDelete}
          permission={permission || { canCreate: false, canRead: false, canUpdate: false, canDelete: false }}

        />
      </Box>

      <ConfirmDialog
        title="Delete Role"
        maxWidth="sm"
        openDialog={openConfirmDialog}
        handleDialogClose={() => setOpenConfirmDialog(false)}
        message={messages.RoleDeleteMsg}
        handleSuccess={handleDeleteConfirm}
      />
    </>


  )
}

export default Role