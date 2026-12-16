import { GadgetArt, ACCESSORIES } from '../../lib/gadgetArt';
import { frameClass } from '../../lib/gadgets';

// eslint-disable-next-line react-refresh/only-export-components
export const decorName = (g) => (g.type === 'photo' ? g.caption?.trim() || 'Photo' : ACCESSORIES.find((a) => a.id === g.variant)?.label || 'Decoration');

/** A plant, trinket or framed photo, standing with its foot at the bottom. */
export default function Decoration({ item, className = 'h-24' }) {
  if (item.type === 'photo') {
    return (
      <span className={`${frameClass(item.frame)} block max-w-full ${className} aspect-[4/5]`}>
        <img src={item.image} alt="" className="w-full h-full object-cover" />
      </span>
    );
  }
  return <GadgetArt variant={item.variant} className={`${className} w-auto max-w-full drop-shadow-md`} />;
}
