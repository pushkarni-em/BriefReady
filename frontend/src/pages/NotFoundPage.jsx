import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="container page-narrow">
      <h1 className="page-title">This page doesn&rsquo;t exist</h1>
      <p className="lede">The link may be old or mistyped. You can start a new brief from here.</p>
      <p>
        <Link className="button button--primary" to="/create">
          Create Your Brief
        </Link>
      </p>
    </section>
  );
}
