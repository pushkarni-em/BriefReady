export default function ErrorNotice({ title = 'Something went wrong', children, id }) {
  return (
    <div className="notice notice--error" role="alert" id={id}>
      <strong className="notice__title">{title}</strong>
      <p className="notice__body">{children}</p>
    </div>
  );
}
