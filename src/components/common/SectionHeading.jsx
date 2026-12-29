export default function SectionHeading({ eyebrow, title, description, alignment = 'left' }) {
  return <div className={`section-heading section-heading--${alignment}`}>
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h2>{title}</h2>
    {description && String(description).split(/\n\s*\n/).map((paragraph) => <p className="section-heading__description" key={paragraph.slice(0, 40)}>{paragraph}</p>)}
  </div>;
}
