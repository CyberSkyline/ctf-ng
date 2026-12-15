import { Flex } from '@radix-ui/themes';
import PageTitle from 'components/PageTitle';
import AdminCountsCard from './AdminCountsCard';
import AdminProvisionerCard from './AdminProvisionerCard';

export default function AdminDashboard() {
  return (
    <>
      <PageTitle page="Admin Dashboard" />
      <Flex direction="column" gap="4" className="flex-grow basis-1/2 h-full">
        <AdminCountsCard />
        <AdminProvisionerCard />
      </Flex>
    </>
  );
}
