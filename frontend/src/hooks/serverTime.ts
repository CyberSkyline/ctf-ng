import useSWR from 'swr';
import { useMemo } from 'react';

class ServerClock {
  private readonly serverTime: Date;

  private readonly receivedAt: Date;

  constructor(serverTime: string) {
    this.serverTime = new Date(serverTime);
    this.receivedAt = new Date();
  }

  get now(): Date {
    return new Date(
      this.serverTime.getTime()
      + (Date.now() - this.receivedAt.getTime()),
    );
  }
}

export default function useServerTime(): ServerClock {
  const { data } = useSWR<{ server_time: string }, Error>('/server_time');

  return useMemo(
    () => new ServerClock(data?.server_time ?? new Date().toISOString()),
    [ data?.server_time ],
  );
}
