import type { AdminUser } from '@/types';
import type { ColDef } from 'ag-grid-community';
import AdminGrid from 'components/AdminGrid';
import RoleBadge from 'components/RoleBadge';
import { Fragment } from 'react/jsx-runtime';
import { Flex } from '@radix-ui/themes';
import PageTitle from 'components/PageTitle';
import UserSidebar from './UserSidebar';
import CreateUserModal from './CreateUserModal';

// specify types explicitly since there's no rowData to infer from
const colDefs: ColDef<AdminUser>[] = [
  {
    field : 'id',
    width : 100,
    headerName : 'ID',
    cellDataType : 'number',
    filter : true,
    floatingFilter : true,
  },
  {
    field : 'name',
    cellDataType : 'text',
    filter : true,
    floatingFilter : true,
    width : 200,
  },
  {
    field : 'email',
    cellDataType : 'text',
    filter : true,
    floatingFilter : true,
    width : 250,
  },
  {
    field : 'roles',
    cellDataType : 'text',
    valueFormatter : (params) => (params.value ?? []).join(', '),
    cellRenderer : ({ value }: {value: string[]}) => (value ?? []).map((role) => (
      <Fragment key={role}>
        <RoleBadge value={role} />
        &nbsp;
      </Fragment>
    )),
    filter : true,
    floatingFilter : true,
    width : 120,
  },
  {
    field : 'registered_at',
    headerName : 'Registered At',
    width : 220,
    cellDataType : 'dateString',
    filter : 'agDateColumnFilter',
    floatingFilter : true,
  },
  {
    field : 'affiliation.name',
    headerName : 'Sponsor',
    cellDataType : 'text',
    filter : true,
    floatingFilter : true,
    width : 200,
  },
  {
    field : 'is_sso',
    headerName : 'SSO',
    width : 100,
    cellDataType : 'boolean',
    filter : true,
    floatingFilter : true,
  },
  {
    field : 'banned',
    width : 100,
    cellDataType : 'boolean',
    filter : true,
    floatingFilter : true,
  },
];

/**
 * User management page for admins.
 */
export default function AdminUsers() {
  return (
    <>
      <PageTitle page="Admin Users" />
      <AdminGrid
        collectionKey="/admin/users"
        columnDefs={colDefs}
        getRowId={(params) => params.data.id.toString()}
        sidebarComponent={UserSidebar}
        toolbar={(
          <Flex direction="row" justify="start">
            <CreateUserModal />
          </Flex>
        )}
      />
    </>
  );
}
