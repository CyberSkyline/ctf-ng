import { useSponsors } from '@/hooks/sponsors';
import AdminGrid from 'components/AdminGrid';
import { ErrorCallout } from 'components/Callouts';
import type { ColDef } from 'ag-grid-community';
import type { Sponsor } from '@/types';
import { Flex } from '@radix-ui/themes';
import PageTitle from 'components/PageTitle';
import SponsorSidebar from './SponsorSidebar';
import SponsorModal from './SponsorModal';

const colDefs: ColDef<Sponsor>[] = [
  {
    field : 'id',
    headerName : 'ID',
  },
  {
    field : 'name',
    headerName : 'Name',
    filter : true,
  },
  {
    field : 'logo',
    headerName : 'Logo URL',
    width : 500,
  },
];

export default function AdminSponsors() {
  const { data, error, isLoading } = useSponsors();

  if (error) {
    return <ErrorCallout>{error.message}</ErrorCallout>;
  }

  return (
    <>
      <PageTitle page="Admin Sponsors" />
      <AdminGrid
        rowData={data || []}
        columnDefs={colDefs}
        loading={isLoading}
        getRowId={(params) => params.data.id.toString()}
        sidebarComponent={SponsorSidebar}
        toolbar={(
          <Flex direction="row" justify="start">
            <SponsorModal />
          </Flex>
        )}
      />
    </>
  );
}
