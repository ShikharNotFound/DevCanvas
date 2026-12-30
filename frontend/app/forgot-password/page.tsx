import InfoPage from '@/components/InfoPage';

export default function Page() {
  return (
    <InfoPage
      title="Password reset"
      items={[
        ['Not available yet', 'This installation cannot send reset emails. Ask whoever runs it for help.'],
      ]}
    />
  );
}
