import useSWR from 'swr';
import { useEffect, useState } from 'react';

type ServerTimeResponse = {
  server_time: string
}

/*
  This is a general purpose hook to get the current server time.
  Use this is precise seconds are not important, but still sync with the server date time.
*/
export function useServerTime() {
  const { data, error } = useSWR<ServerTimeResponse, Error>('/server_time', {
    revalidateOnFocus : true,
    revalidateOnReconnect : true,
  });

  // fallback on new Date if server fails
  const serverTime = error || !data
    ? new Date()
    : new Date(data.server_time);

  return serverTime;
}

/*
  This is a highly specific time hook.
  Use this for timers or countdowns where precise seconds are important.
*/
export function useServerClock() {
  const { data } = useSWR<ServerTimeResponse, Error>(
    '/server_time',
    {
      refreshInterval : 60000,
      revalidateOnFocus : true,
      revalidateOnReconnect : true,
    },
  );

  // Fallback on new Date if server call fails
  const [ serverTime, setServerTime ] = useState<Date>(new Date());

  useEffect(() => {
    if (!data?.server_time) return () => {};

    const receivedAt = performance.now();
    const serverTimestamp = new Date(data.server_time).getTime();

    if (Number.isNaN(serverTimestamp)) return () => {};

    const updateTime = () => {
      const elapsed = performance.now() - receivedAt;
      setServerTime(new Date(serverTimestamp + elapsed));
    };

    updateTime();

    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, [ data ]);

  return serverTime;
}
