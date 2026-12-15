import { radixTheme } from '@/grid';
import { useMyTickets } from '@/hooks/support';
import type { Ticket } from '@/types';
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  Link as RadixLink,
} from '@radix-ui/themes';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';
import { ErrorCallout } from 'components/Callouts';
import PageTitle from 'components/PageTitle';
import { StatusBadgeCell } from 'components/StatusBadge';
import { isUndefined } from 'lodash';
import { Link, useNavigate } from 'react-router';

// A real link: rows opened on click or Space but not Enter, and nothing said they could be opened (WCAG 2.1.1, 4.1.2).
function SubjectCell({ data : ticket, value }: ICellRendererParams<Ticket, string>) {
  return ticket && (
    <RadixLink asChild><Link to={`/support/${ticket.id}`}>{value}</Link></RadixLink>
  );
}

export default function Support() {
  const navigate = useNavigate();

  const { data, error } = useMyTickets();

  const colDefs: ColDef<Ticket>[] = [
    {
      field : 'subject',
      headerName : 'Subject',
      cellRenderer : SubjectCell,
    },
    { field : 'event_name', headerName : 'Event Name' },
    { field : 'status', headerName : 'Status', cellRenderer : StatusBadgeCell },
    {
      field : 'opened_timestamp',
      headerName : 'Created Date',
      cellDataType : 'dateString',
    },
    {
      field : 'last_updated',
      headerName : 'Last Updated Date',
      cellDataType : 'dateString',
    },
  ];

  return (
    <Container size="4">
      <PageTitle page="Support Tickets" />
      <Flex gap="3" direction="column">
        <Heading as="h1" size="7">Support Tickets</Heading>
        {!isUndefined(error)
          ? <ErrorCallout>{error?.message}</ErrorCallout>
          : (
            <>
              <Box maxWidth="200px">
                <Button asChild>
                  <Link to="/support/createTicket">Create Ticket</Link>
                </Button>
              </Box>
              <AgGridReact
                theme={radixTheme}
                rowData={data}
                columnDefs={colDefs}
                domLayout="autoHeight"
                // Keep the whole row clickable for mouse users; a click on the Subject link is left to the link.
                onRowClicked={(e) => {
                  if ((e.event?.target as Element | null)?.closest('a')) return;
                  navigate(`/support/${e.data?.id}`);
                }}
                // The grid keeps focus on the cell, not the link inside it, so open the ticket from any cell.
                onCellKeyDown={(e) => {
                  const event = e.event as KeyboardEvent | null;
                  if (!event || (event.target as Element).closest('a')) return;
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    navigate(`/support/${e.data?.id}`);
                  }
                }}
                defaultColDef={{ flex : 1 }}
              />
            </>
          )}
      </Flex>
    </Container>
  );
}
