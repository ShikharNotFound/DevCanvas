import InfoPage from '@/components/InfoPage';

export default function Page() {
  return (
    <InfoPage
      title="Features"
      items={[
        ['Agent team', 'Separate agents for requirements, design, architecture, code and QA.'],
        ['Repair loop', 'Failed checks are sent back to a fixer.'],
        ['Your code', 'Follow the log and download the result as a zip.'],
      ]}
    />
  );
}
