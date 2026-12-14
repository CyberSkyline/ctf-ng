import useSWR from "swr";
import { useEffect, useState } from "react";

/*
  This is a general purpose hook to get the current server time.
  Use this is precise seconds are not important, but still sync with the server date time.
*/
export function useServerTime() {
  const { data, error } = useSWR<string, Error>("/server_time", {
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
  });

  const serverTime = error || !data
    ? new Date()
    : new Date(data.server_time)

  return serverTime
}


/*
  This is a highly specific time hook.
  Use this for timers or countdowns where precise seconds are important.
*/
export function useServerClock() {
  const { data, error, isLoading } = useSWR<string, Error>(
    '/server_time',
    {
      refreshInterval: 60000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    },
  )

  const [serverTime, setServerTime] = useState<Date | null>(null)

  useEffect(() => {
    if (!data) return

    const receivedAt = performance.now()

    const updateTime = () => {
      const elapsed = performance.now() - receivedAt

      setServerTime(new Date(data.server_time + elapsed))
    }

    updateTime()

    const interval = setInterval(updateTime, 1000)

    return () => clearInterval(interval)
  }, [data])

  return {
    serverTime,
    error,
    isLoading,
  }
}
