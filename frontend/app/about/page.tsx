import InfoPage from '@/components/InfoPage';

export default function Page() {
  return (
    <InfoPage
      title="About DevCanvas"
      items={[
        ['What it is', 'An open source project that turns a software idea into a working starting point.'],
        ['Review before use', 'Generated code can contain mistakes. Read and test it before relying on it.'],
      ]}
    />
  );
}
