import { Link } from 'react-router-dom';
import Container from '../../components/common/Container';
import BackButton from '../../components/common/BackButton';
import { policies } from '../../data/policies';
import './policy.css';

export default function PolicyPage({ policy: key }) {
  const policy = policies[key];
  const other = key === 'returns' ? policies.shipping : policies.returns;

  return <section className="page-section policy-page"><Container>
    <article className="policy-page__article">
      <div className="page-back page-back--inline"><BackButton fallback="/" /></div>
      <p className="eyebrow">{policy.eyebrow}</p>
      <h1>{policy.title}</h1>
      <p className="policy-page__intro">{policy.intro}</p>

      {policy.sections.map((section) => <section key={section.title} className="policy-page__section">
        <h2>{section.title}</h2>
        {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {section.items && <ul>{section.items.map((item) => <li key={item}>{item}</li>)}</ul>}
        {section.after?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {section.contact && <p><Link to="/contact">Contact Customer Care</Link></p>}
      </section>)}

      <nav className="policy-page__more" aria-label="More customer care">
        <Link to={other.path}>{other.title}</Link>
        <Link to="/size-guide">Size Guide</Link>
        <Link to="/contact">Contact Us</Link>
      </nav>
    </article>
  </Container></section>;
}
