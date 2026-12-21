import { apiMutation } from '@/fetchers';
import type {
  ContainerImageListing,
  ContainerInstance,
  ContainerStatus,
  Deployment,
} from '@/types';
import useSWR, { mutate } from 'swr';

export function useCurrentChallengeId() {
  return useSWR<number | null, Error>('/container/me/current_challenge');
}

export function connectWorkspace(eventId: number, challengeId: number) {
  return apiMutation(`/events/${eventId}/challenge/${challengeId}/containers`, undefined, {
    method : 'POST',
  }).then(() => {
    // refresh the current challenge ID after connecting workspace
    mutate('/container/me/current_challenge', challengeId);
  });
}

export function recycleChallengeContainers(eventId: number, challengeId: number) {
  return apiMutation(`/events/${eventId}/challenge/${challengeId}/containers/recycle`, undefined, {
    method : 'POST',
  }).then(() => {
    mutate('/container/me/current_challenge');
  });
}

/* ADMIN ENDPOINTS */

export function useDeployment(selectedId: number | null) {
  return useSWR<Deployment, Error>(selectedId ? `/admin/container/deployment/${selectedId}` : null);
}

export function useDeploymentServices(challengeId: number | null, teamId: number | null) {
  return useSWR<ContainerInstance[], Error>(
    challengeId && teamId ? `/admin/container/challenge/${challengeId}/team/${teamId}/services` : null,
  );
}

export function useDeploymentVariables(challengeId: number | null, teamId: number | null) {
  return useSWR<Record<string, string>, Error>(
    challengeId && teamId ? `/admin/container/challenge/${challengeId}/team/${teamId}/variables` : null,
  );
}

export function useContainerStatus(id: number) {
  return useSWR<ContainerStatus, Error>(`/admin/container/${id}/status`, {
    refreshInterval : 5000, // Refresh every 5 seconds
  });
}

export function useContainerLogs(containerId: number) {
  return useSWR<string, Error>(`/admin/container/${containerId}/logs`, {
    dedupingInterval : 100, // Deduplicate requests for only 100ms - reopening logs should not use stale data
  });
}

export function useProvisionerStats() {
  return useSWR<{ containers_running: number; os: string; cpus: number, memory: number }, Error>(
    '/admin/container/stats',
    { refreshInterval : 30000 }, // Refresh metrics every 30 sec while they are on the page
  );
}

export function restartContainer(containerId: number) {
  return apiMutation(`/admin/container/${containerId}/restart`, undefined, {
    method : 'POST',
  }).then(() => {
    mutate(`/admin/container/${containerId}/status`);
  });
}

export function recycleContainer(containerId: number) {
  return apiMutation(`/admin/container/${containerId}/recycle`, undefined, {
    method : 'POST',
  }).then(() => {
    mutate(`/admin/container/${containerId}/status`);
  });
}

export function recycleDeployment(challengeId: number, teamId: number) {
  return apiMutation(`/admin/container/challenge/${challengeId}/team/${teamId}/recycle`, undefined, {
    method : 'POST',
  }).then(() => {
    mutate(`/admin/container/challenge/${challengeId}/team/${teamId}/services`);
  });
}

export function deleteDeployment(challengeId: number, teamId: number) {
  return apiMutation(`/admin/container/challenge/${challengeId}/team/${teamId}/delete`, undefined, {
    method : 'POST',
  }).then(() => {
    mutate(`/admin/container/challenge/${challengeId}/team/${teamId}/services`);
    mutate('/admin/container/deployment');
  });
}

export function connectDeployment(challengeId: number, teamId: number) {
  return apiMutation(`/admin/container/challenge/${challengeId}/team/${teamId}/connect`, undefined, {
    method : 'POST',
  });
}

export function restartWorkspace() {
  return apiMutation('/container/me/restart', undefined, {
    method : 'POST',
  });
}

export function pullVNCImage() {
  return apiMutation('/admin/container/vnc/pull', undefined, {
    method : 'POST',
  });
}

export function useContainerImages() {
  return useSWR<ContainerImageListing, Error>('/admin/container/images');
}

/**
 * Pulls an image onto every docker host. Progress arrives over the socket with the image as the pull status id.
 */
export function pullContainerImage(image: string) {
  return apiMutation('/admin/container/images/pull', { image }, {
    method : 'POST',
  });
}

/**
 * Gets image pull status based on a blueprint ID.
 * data is undefined if no pull was requested.
 * @param id blueprint ID, "VNC" for the VNC image, or the image name for pulls from the images page.
 */
export function useImagePullStatus(id: string | number) {
  return useSWR<
    { status: 'pulling', percent: number } | { status: 'success' } | { status: 'fail', error: string }
  >([ 'pull-status', id ], null);
}
