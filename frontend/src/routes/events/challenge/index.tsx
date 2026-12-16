import { APIPREFIX } from '@/constants';
import { useCurrentUser } from '@/hooks/users';
import { useBreakpoint } from '@/util';
import {
  Card,
  Flex,
  Text,
  Inset,
  Spinner,
} from '@radix-ui/themes';
import { ErrorCallout } from 'components/Callouts';
import { announce } from 'components/LiveAnnouncer';
import Terminal from 'components/Terminal';
import { useEffect, useState } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { twMerge } from 'tailwind-merge';
import ChallengeSidebar from './ChallengeSidebar';

function WorkspaceConnecting() {
  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
    >
      <Text size="6" weight="bold">Connecting to workspace...</Text>
      <Spinner className="mt-4" />
    </Flex>
  );
}

function WorkspaceErrorMessage() {
  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
    >
      <ErrorCallout announce>
        Unable to connect to your workspace. Please try reloading the page, or contact support if the issue persists.
      </ErrorCallout>
    </Flex>
  );
}

// Terminal into the user's workspace, used instead of NoVNC for users with the accessibility flag.
function TerminalWorkspace() {
  return (
    <Inset
      side="all"
      className="grow shrink bg-black"
    >
      <Terminal
        url={`${APIPREFIX}/container/exec`}
        screenReaderMode
        // The connecting message is replaced silently, so tell screen reader users the workspace is ready (WCAG 4.1.3).
        onConnect={() => announce('Workspace connected')}
        className="h-full"
      />
    </Inset>
  );
}

function VncWorkspace() {
  const [ workspaceUp, setWorkspaceUp ] = useState(false);
  const [ workspaceError, setWorkspaceError ] = useState(false);

  // Polling logic to gracefully wait for the workspace to be ready.
  // NoVNC will give up instantly if the workspace isn't ready yet, so we need to
  // check first before rendering the iframe
  useEffect(() => {
    let timer = null;
    let attempts = 0;
    // Probe sockets can still open after cleanup (route change, StrictMode's double effect) or several retries can
    // open close together; act on the first success of the current effect only, so "connected" is announced once.
    let settled = false;

    const checkWorkspace = () => {
      if (attempts >= 6) {
        // Once we've made 6 attempts (30 seconds), give up and show error
        clearInterval(timer!);
        setWorkspaceError(true);
      }

      // Try to connect to the websockify instance running in the workspace container.
      const socket = new WebSocket(`${APIPREFIX}/vnc/access/websockify`);
      attempts += 1;

      // If the socket opens, the workspace is up - close our socket and start NoVNC.
      socket.onopen = () => {
        socket.close();
        if (settled) return;
        settled = true;
        setWorkspaceUp(true);
        // The spinner is replaced silently, so tell screen reader users the workspace is ready (WCAG 4.1.3).
        announce('Workspace connected');
        clearInterval(timer!);
      };
    };

    timer = setInterval(checkWorkspace, 5000);
    checkWorkspace();

    return () => {
      settled = true;
      clearInterval(timer);
    };
  }, []);

  if (workspaceError) return <WorkspaceErrorMessage />;
  if (!workspaceUp) return <WorkspaceConnecting />;

  return (
    <Inset
      side="all"
      className="grow shrink"
    >
      <iframe
        title="VNC session"
        className="w-full h-full"
        src={`${PUBLIC_BASE}/novnc/vnc.html?autoconnect=true&path=${APIPREFIX}/vnc/access/websockify&resize=remote&reconnect=true`}
      />
    </Inset>
  );
}

export default function Challenge() {
  const isHorizontal = useBreakpoint('1280px');

  // Wait for the user to load so accessibility users never see the VNC view flash first.
  const { data : currentUser, error : userError } = useCurrentUser();

  let workspace;
  if (userError) {
    workspace = <WorkspaceErrorMessage />;
  } else if (!currentUser) {
    workspace = <WorkspaceConnecting />;
  } else if (currentUser.accessibility) {
    workspace = <TerminalWorkspace />;
  } else {
    workspace = <VncWorkspace />;
  }

  return (
    <Group
      orientation={isHorizontal ? 'horizontal' : 'vertical'}
      className="absolute inset-2 !flex-col-reverse xl:!flex-row"
      // override the inline 100% width/height from react-resizable-panels, which over-constrains the absolute inset
      style={{ width : 'auto', height : 'auto' }}
    >
      <Panel defaultSize="512px" minSize="512px" maxSize="50%">
        <ChallengeSidebar />
      </Panel>

      <Separator
        className={twMerge(
          'hover:bg-(--accent-6) focus:bg-(--accent-9) focus:outline-0 p-1 bg-clip-content box-content transition-colors',
          isHorizontal && 'w-0.5',
          !isHorizontal && 'h-0.5',
        )}
      />

      <Panel defaultSize="75%" minSize="50%">
        <Card
          className="grow basis-128 !flex flex-col items-stretch justify-center h-full"
        >
          {workspace}
        </Card>
      </Panel>
    </Group>
  );
}
