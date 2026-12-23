import { useMemo, useState } from 'react';
import type { Project } from '../content/portfolio/projectlist';
import { ModalProvider } from './modal/ModalContext';
import PortfolioCard from './PortfolioCard';
import Tag from './Tag';
import Button from './Button';

interface PortfolioBrowserProps {
  projects: Project[];
}

// React island: the tag filters and project cards on the portfolio page.
// Its layout styles are in pages/_Portfolio.css with the rest of that page.
export default function PortfolioBrowser({ projects }: PortfolioBrowserProps) {
  // This is to handle tags set in lowercase by accident
  const allTags = useMemo(() => {
    const byKey = new Map<string, string>();
    projects.forEach((p) =>
      p.tags?.forEach((t) => {
        const key = t.toLowerCase();
        if (!byKey.has(key)) byKey.set(key, t);
      })
    );
    return Array.from(byKey.values()).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  // Holds lowercase keys, not display strings.
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const toggleTag = (tag: string) => {
    const key = tag.toLowerCase();
    setSelectedTags((current) =>
      current.includes(key) ? current.filter((t) => t !== key) : [...current, key]
    );
  };

  const visibleProjects =
    selectedTags.length === 0
      ? projects
      : projects.filter((p) => p.tags?.some((t) => selectedTags.includes(t.toLowerCase())));

  return (
    <ModalProvider>
      <div className="portfolioPage-filters">
        <p className="portfolioPage-filterHint">Click the tags to filter</p>
        <div className="portfolioPage-tagRow">
          {allTags.map((tag) => (
            <Tag
              key={tag}
              selected={selectedTags.includes(tag.toLowerCase())}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </Tag>
          ))}
        </div>
        {selectedTags.length > 0 && (
          <Button className="portfolioPage-clearAll" variant="ghost" onClick={() => setSelectedTags([])}>
            Clear all
          </Button>
        )}
      </div>

      <div className="portfolioPage-grid">
        {visibleProjects.map((project) => (
          <PortfolioCard key={project.slug ?? project.id} project={project} />
        ))}
      </div>
    </ModalProvider>
  );
}
