import { useState } from 'react';
import { Tractor } from 'lucide-react';
import { imgUrl } from '../api';

/** Image with a friendly placeholder when missing or broken. */
export default function SmartImage({ src, alt = '', className = '', iconSize = 40 }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`img-placeholder ${className}`} aria-label={alt}>
        <Tractor size={iconSize} strokeWidth={1.4} />
      </div>
    );
  }
  return <img className={className} src={imgUrl(src)} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}
