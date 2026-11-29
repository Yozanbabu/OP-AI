export default function Brand({ ariaLabel }) {
  return (
    <a className="brand" href="/" aria-label={ariaLabel}>
      <img src="/assets/opai-logo-96.png" alt="" width={30} height={30} />
      OPAI
    </a>
  );
}
