import InfoPage from '@/components/InfoPage';

export default function Page() {
  return (
    <InfoPage
      title="From idea to code"
      items={[
        ['1. Plan', 'The PM agent turns your description into requirements.'],
        ['2. Design', 'An optional designer and the architect describe the look and the system.'],
        ['3. Build', 'The developer agent writes the files.'],
        ['4. Check', 'Builds and tests run, failures are repaired, and QA checks the requirements.'],
      ]}
    />
  );
}
