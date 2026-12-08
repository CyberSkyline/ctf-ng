import { ROUTEPREFIX } from '@/constants';
import { Card, Inset } from '@radix-ui/themes';
import { useTheme } from 'next-themes';
import { useEffect } from 'react';
import PageTitle from 'components/PageTitle';

export default function AdminReports() {
  useEffect(() => {
    if (localStorage.getItem('grafana.navigation.docked') === null) {
      localStorage.setItem('grafana.navigation.docked', 'false');
    }
  }, []);

  const { resolvedTheme } = useTheme();

  return (
    <>
      <PageTitle page="Admin Reports" />
      <Card className="h-full w-full !flex flex-col">
        <Inset side="all" className="grow shrink">
          <iframe
            title="Grafana"
            className="w-full h-full"
            src={`${ROUTEPREFIX}/admin/grafana/dashboards?theme=${resolvedTheme}`}
          />
        </Inset>
      </Card>
    </>
  );
}
