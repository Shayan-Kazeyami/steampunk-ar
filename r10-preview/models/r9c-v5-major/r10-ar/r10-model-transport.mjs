const ATTEMPT_TIMEOUT_MS = 120_000;

class InterruptedModelDownload extends Error {}

async function digest(blob) {
  const bytes = await blob.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function hasPinnedLength(response, bytes) {
  const encoding = response.headers.get('content-encoding')?.toLowerCase();
  return (!encoding || encoding === 'identity') &&
    response.headers.get('content-length') === String(bytes);
}

async function readBoundedBody(body, bytes, path, onBytes) {
  const buffer = new Uint8Array(bytes);
  const reader = body.getReader();
  let received = 0;
  let complete = false;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) {
        complete = true;
        break;
      }
      if (received + value.byteLength > bytes) {
        throw new Error(`Model part exceeded expected size: ${path}`);
      }
      buffer.set(value, received);
      received += value.byteLength;
      onBytes(received);
    }
    if (received !== bytes) throw new InterruptedModelDownload('Incomplete model body.');
    return new Blob([buffer]);
  } finally {
    if (!complete) void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

async function downloadPart(url, path, bytes, signal, onBytes, buffered) {
  signal.throwIfAborted();
  const timeout = AbortSignal.timeout(ATTEMPT_TIMEOUT_MS);
  const requestSignal = AbortSignal.any([signal, timeout]);
  try {
    const response = await fetch(url, {
      signal: requestSignal,
      credentials: 'same-origin',
      redirect: 'error',
      cache: buffered ? 'reload' : 'default',
    });
    if (response.status !== 200 || !response.body || response.redirected) {
      void response.body?.cancel().catch(() => {});
      throw new Error(`Unavailable model part: ${path}`);
    }

    let blob;
    if (buffered) {
      // An unencoded HTTP response with the exact Content-Length is already bounded.
      blob = hasPinnedLength(response, bytes)
        ? await response.blob()
        : await readBoundedBody(response.body, bytes, path, onBytes);
    } else {
      let received = 0;
      const stream = response.body.pipeThrough(new TransformStream({
        transform(chunk, output) {
          received += chunk.byteLength;
          if (received > bytes) throw new Error(`Model part exceeded expected size: ${path}`);
          onBytes(received);
          output.enqueue(chunk);
        },
      }));
      blob = await new Response(stream).blob();
    }
    requestSignal.throwIfAborted();
    if (blob.size < bytes) throw new InterruptedModelDownload('Incomplete model body.');
    if (blob.size > bytes) throw new Error(`Model part exceeded expected size: ${path}`);
    return blob;
  } catch (error) {
    signal.throwIfAborted();
    if (timeout.aborted || error instanceof TypeError || error instanceof InterruptedModelDownload) {
      throw new InterruptedModelDownload(`Interrupted model transfer: ${path}`, {cause: error});
    }
    throw error;
  }
}

export async function readVerifiedModelPart({url, path, part, signal, onBytes, verifiedParts}) {
  signal.throwIfAborted();
  const key = `${url}|${part.bytes}|${part.sha256}`;
  const saved = verifiedParts.get(key);
  if (saved) {
    onBytes(saved.size);
    return saved;
  }

  let blob;
  try {
    blob = await downloadPart(url, path, part.bytes, signal, onBytes, false);
  } catch (error) {
    if (!(error instanceof InterruptedModelDownload)) throw error;
    onBytes(0);
    try {
      blob = await downloadPart(url, path, part.bytes, signal, onBytes, true);
    } catch (fallbackError) {
      if (!(fallbackError instanceof InterruptedModelDownload)) throw fallbackError;
      throw new Error(`Connection interrupted while downloading ${path}.`, {cause: fallbackError});
    }
  }

  if (await digest(blob) !== part.sha256) throw new Error(`Model part did not verify: ${path}`);
  signal.throwIfAborted();
  verifiedParts.set(key, blob);
  onBytes(blob.size);
  return blob;
}
