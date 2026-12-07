import {
  COLOR_NEGATIVE,
  COLOR_POSITIVE,
  COLOR_WARNING,
  type AccentColor,
} from '@/constants';
import { pullContainerImage, useContainerImages, useImagePullStatus } from '@/hooks/container';
import type { ContainerImage, ContainerImageStatus } from '@/types';
import { formatDate } from '@/util';
import {
  Badge,
  Button,
  Code,
  Flex,
  Text,
} from '@radix-ui/themes';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import AdminGrid from 'components/AdminGrid';
import { ErrorCallout, WarningCallout } from 'components/Callouts';
import ImagePullStatus from 'components/ImagePullStatus';
import Modal from 'components/Modal';
import { useMemo } from 'react';
import { TbDownload, TbRefresh } from 'react-icons/tb';

const STATUS_BADGES: Record<ContainerImageStatus, { label: string; color: AccentColor | 'gray' }> = {
  synced : { label : 'Synced', color : COLOR_POSITIVE },
  missing : { label : 'Missing', color : COLOR_NEGATIVE },
  mismatch : { label : 'Mismatch', color : COLOR_WARNING },
  unknown : { label : 'Unknown', color : 'gray' },
};

function PullImageAction({ image }: { image: ContainerImage }) {
  const { data : pull } = useImagePullStatus(image.image);

  return (
    <Flex direction="row" align="center" gap="2" className="h-full">
      <Modal
        title="Pull Image"
        description={`This will pull ${image.image} onto every docker host.`}
        submitVerb="Pull"
        submitColor={COLOR_WARNING}
        onSubmit={() => pullContainerImage(image.image)}
        trigger={(
          <Button size="1" variant="soft" color={COLOR_WARNING} loading={pull?.status === 'pulling'}>
            <TbDownload />
            Pull
          </Button>
        )}
      >
        <WarningCallout>
          {image.workspace
            ? 'Existing workspaces will need to be recycled to use an updated image.'
            : 'Existing deployments will need to be recycled to use an updated image.'}
        </WarningCallout>
      </Modal>
      <ImagePullStatus id={image.image} />
    </Flex>
  );
}

function ImageCell({ value, data }: ICellRendererParams<ContainerImage, string>) {
  return (
    <Flex direction="row" align="center" gap="2" className="h-full">
      {data?.workspace && <Badge color="gray">Workspace</Badge>}
      <Text>{value}</Text>
    </Flex>
  );
}

function StatusCell({ value }: ICellRendererParams<ContainerImage, ContainerImageStatus>) {
  const badge = value ? STATUS_BADGES[value] : STATUS_BADGES.unknown;
  return <Badge color={badge.color}>{badge.label}</Badge>;
}

function ActionsCell({ data }: ICellRendererParams<ContainerImage>) {
  return data ? <PullImageAction image={data} /> : null;
}

function hostColumn(host: string, unreachable: boolean): ColDef<ContainerImage> {
  return {
    headerName : host,
    // Plain text value so the column can be filtered by present / missing / unreachable
    valueGetter : ({ data }) => {
      if (unreachable) return 'unreachable';
      return data?.hosts[host] ? 'present' : 'missing';
    },
    cellRenderer : ({ value, data }: ICellRendererParams<ContainerImage, string>) => {
      const onHost = data?.hosts[host];
      if (!onHost) {
        return <Text color={value === 'missing' ? COLOR_NEGATIVE : 'gray'}>{value}</Text>;
      }
      return (
        <Text title={onHost.created ? `Created ${formatDate(onHost.created)}` : undefined}>
          present
          {' '}
          <Code color="gray" size="1">{onHost.id.replace('sha256:', '').slice(0, 12)}</Code>
        </Text>
      );
    },
    filter : true,
    floatingFilter : true,
    width : 220,
  };
}

/**
 * Admin page listing every challenge image and the workspace image, and which docker hosts have them.
 */
export default function AdminImages() {
  const {
    data, error, isLoading, isValidating, mutate,
  } = useContainerImages();

  const colDefs = useMemo<ColDef<ContainerImage>[]>(() => [
    {
      field : 'image',
      headerName : 'Image',
      cellDataType : 'text',
      filter : true,
      floatingFilter : true,
      flex : 1,
      minWidth : 300,
      cellRenderer : ImageCell,
    },
    {
      field : 'status',
      headerName : 'Status',
      filter : true,
      floatingFilter : true,
      width : 130,
      valueFormatter : ({ value }) => STATUS_BADGES[value as ContainerImageStatus]?.label ?? value,
      cellRenderer : StatusCell,
    },
    ...(data?.hosts ?? []).map((host) => hostColumn(host, data?.unreachable.includes(host) ?? false)),
    {
      headerName : 'Events',
      valueGetter : ({ data : row }) => (row?.workspace ? 'All' : row?.events.map((event) => event.name).join(', ')),
      filter : true,
      floatingFilter : true,
      width : 250,
    },
    {
      headerName : 'Challenges',
      valueGetter : ({ data : row }) => row?.challenges.length ?? 0,
      tooltipValueGetter : ({ data : row }) => row?.challenges.map((challenge) => challenge.name).join(', '),
      cellDataType : 'number',
      filter : true,
      width : 120,
    },
    {
      colId : 'actions',
      headerName : 'Actions',
      sortable : false,
      width : 220,
      cellRenderer : ActionsCell,
    },
  ], [ data?.hosts, data?.unreachable ]);

  if (error) {
    return <ErrorCallout>{error.message}</ErrorCallout>;
  }

  return (
    <>
      <title>Admin Images</title>
      <AdminGrid
        rowData={data?.images ?? []}
        columnDefs={colDefs}
        loading={isLoading}
        getRowId={(params) => params.data.image}
        stopCellSelection={[ 'actions' ]}
        toolbar={(
          <Flex direction="column" gap="3">
            <Flex direction="row" justify="start">
              <Button variant="soft" color="gray" loading={isValidating} onClick={() => mutate()}>
                <TbRefresh />
                Refresh
              </Button>
            </Flex>
            {!!data?.unreachable.length && (
              <WarningCallout>
                Could not list images on
                {' '}
                {data.unreachable.join(', ')}
                . Their columns show as unreachable.
              </WarningCallout>
            )}
          </Flex>
        )}
      />
    </>
  );
}
