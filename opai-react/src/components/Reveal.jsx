import useReveal from '../hooks/useReveal.js';

/* Fades/slides its content in the first time it scrolls into view (the old `.rv` / `.in` classes). */
export default function Reveal({ as: Tag = 'div', className = '', children, ...rest }) {
  const [ref, shown] = useReveal();
  const cls = [className, 'rv', shown ? 'in' : ''].filter(Boolean).join(' ');
  return (
    <Tag ref={ref} className={cls} {...rest}>
      {children}
    </Tag>
  );
}
