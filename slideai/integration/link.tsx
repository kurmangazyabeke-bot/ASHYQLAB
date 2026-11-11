import React from 'react';
import {hrefFor, internalPath, useRouter} from './navigation';

export default function Link({href = '/', onClick, ...props}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const router = useRouter();
  return <a {...props} href={hrefFor(href)} onClick={event => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || props.target || !internalPath(href)) return;
    event.preventDefault();
    router.push(href);
  }} />;
}
