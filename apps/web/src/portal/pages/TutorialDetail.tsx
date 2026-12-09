import { useParams } from 'react-router-dom';
import { humanizeSlug } from '../components/Breadcrumbs';
import { PageHeader } from '../components/PageHeader';
import { UnavailableCard } from '../components/UnavailableCard';

export function TutorialDetail() {
  const { slug = '' } = useParams();
  return (
    <>
      <PageHeader title={slug ? humanizeSlug(slug) : 'Tutorial'} description="Este tutorial ainda não foi publicado." />
      <UnavailableCard />
    </>
  );
}
