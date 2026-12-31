// The files that a person chooses, with the window of their computer.

/** `accept`: the sorts of file, as a field takes them. Empty when they choose none. */
export function chosenFiles(accept: string, multiple = false): Promise<File[]> {
  const field = Object.assign(document.createElement('input'), { type: 'file', multiple, accept });
  return new Promise((done) => {
    field.addEventListener('change', () => done([...field.files ?? []]));
    field.addEventListener('cancel', () => done([]));
    field.click();
  });
}
