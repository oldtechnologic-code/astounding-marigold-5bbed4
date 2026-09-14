import { PageBand } from "@/components/site/page-band";

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return <PageBand eyebrow={eyebrow} title={title} description={description} />;
}
