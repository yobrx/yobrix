// Prints a piece of a page without what is around it: a copy of it goes to the printer from a frame that nobody sees.

/** `styles`: those that the piece is drawn with. */
export async function printApart(piece: HTMLElement, styles: string): Promise<void> {
  const frame = Object.assign(document.createElement('iframe'), { title: '' });
  frame.style.cssText = 'position: fixed; width: 0; height: 0; border: 0; visibility: hidden;';
  document.body.append(frame);
  const [inside, around] = [frame.contentDocument, frame.contentWindow];
  if (!inside || !around) return frame.remove();
  const style = inside.createElement('style');
  style.textContent = styles;
  inside.head.append(style);
  const room = inside.createElement('div');
  room.className = 'print-room';
  room.append(inside.importNode(piece, true));
  inside.body.append(room);
  await Promise.all([...inside.images].map((image) => image.decode().catch(() => undefined)));
  around.addEventListener('afterprint', () => frame.remove());
  around.print();
}
