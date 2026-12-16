import { WebglAddon } from '@xterm/addon-webgl';
import { Terminal as XTerm } from '@xterm/xterm';
import '@xterm/xterm/css/xterm.css';
import { useCallback, useEffect, useRef } from 'react';
import { twMerge } from 'tailwind-merge';

interface TerminalProps {
  /** WebSocket path of the exec endpoint to connect to. */
  url: string;
  /** Enable xterm's screen reader support (renders an accessible text buffer). */
  screenReaderMode?: boolean;
  /** Called each time the socket successfully connects. */
  onConnect?: () => void;
  className?: string;
}

export default function Terminal({
  url, screenReaderMode = false, onConnect, className,
}: TerminalProps) {
  const termRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  // keep the latest callback without re-triggering the socket connection when it changes.
  const onConnectRef = useRef(onConnect);
  useEffect(() => {
    onConnectRef.current = onConnect;
  }, [ onConnect ]);

  // eslint-disable-next-line consistent-return
  const connectSocket = useCallback(() => {
    if (!xtermRef.current) return; // bail if we don't have a terminal to connect to.

    // connect to the exec service endpoint.
    const ws = new WebSocket(url);
    const term = xtermRef.current;

    ws.onopen = () => {
      // when socket connects, reset the terminal to remove any disconnected message.
      term.reset();
      onConnectRef.current?.();
    };

    ws.onclose = (e) => {
      // when socket closes, show disconnected message.
      term.writeln(`\x1b[0;31mTerminal Disconnected (${e.code})`);
    };

    // start piping data between socket and terminal.
    ws.onmessage = async (event) => {
      term.write(await event.data.text());
    };
    xtermRef.current.onData((data) => {
      ws.send(data);
    });

    socketRef.current = ws;
  }, [ url ]);

  useEffect(() => {
    if (!termRef.current) return;

    if (!xtermRef.current) {
      // if we don't have an existing terminal, create it.
      const term = new XTerm({
        fontFamily : 'monospace',
        screenReaderMode,
      });

      // setup webgl addon for better performance.
      const webgl = new WebglAddon();
      webgl.onContextLoss(() => {
        webgl.dispose();
      });

      term.loadAddon(webgl);
      term.open(termRef.current);

      // show initial connecting message until socket connects.
      term.writeln('\x1b[0;34mConnecting to terminal...');

      xtermRef.current = term;
    }

    // timeout to debounce socket connection. prevents double socket connections in strict mode.
    const timeout = setTimeout(connectSocket, 100);

    // eslint-disable-next-line consistent-return
    return () => {
      // cancel socket connection if it hasn't happened yet.
      clearTimeout(timeout);

      // clean up socket if it exists.
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }

      // dispose terminal instance.
      if (xtermRef.current) {
        xtermRef.current.dispose();
        xtermRef.current = null;
      }
    };
  }, [ connectSocket, screenReaderMode ]);

  return (
    <div ref={termRef} className={twMerge('rounded overflow-clip', className)} />
  );
}
