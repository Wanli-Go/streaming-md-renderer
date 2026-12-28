/** The whole text so far, each time that more of it comes. */
export async function* textFrom(url: string): AsyncGenerator<string> {
  const response = await fetch(url);
  let text = '';
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    text += read.value;
    yield text;
  }
}
